"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { ExamShell } from "@/components/exam/exam-shell";
import { Textarea } from "@/components/ui/textarea";
import { newAttemptId, useLeaveGuard } from "@/components/exam/use-exam";
import { DEVICE_STATUS, deviceWriter, useWritingConnection, writingDeviceKey, type DeviceCopy, type DeviceStatus } from "./writing-device";
import { Task1Chart } from "@/components/learning/task1-chart";
import { formatDateTime } from "@/lib/utils";
import { AccountDraftPanel, useAccountDraft } from "./account-draft-panel";
import type { Task1ChartData } from "@/lib/writing-data";
import { L1Hint } from "@/components/l1/l1-hint";
import { writingInstructionText } from "@/lib/l1/hints";

const OFFLINE_NOTICE = "No submission sent. Submit again when you are back online.";

interface WritingEditorProps {
  prompt: {
    id: string;
    title: string;
    prompt: string;
    type: string;
    imageUrl?: string;
    chart?: Task1ChartData[];
  };
  config: {
    title: string;
    timeLimit: number;
    wordCount: number;
    type: string;
  };
  userId: string;
  cloudDraftsEnabled?: boolean;
  /** This essay completes exam homework (sent with the submission; the server re-validates it). */
  homework?: { id: string; title: string; due: string; /** e.g. "Your first attempt with at least 120 words on the task counts." */ rule?: string };
}

export default function WritingEditor(props: WritingEditorProps) {
  // Key the component holding refs too: a route update must never copy another
  // learner's text, timer or idempotency key into the next editor.
  const scope = writingDeviceKey(props.userId, props.config.type, props.prompt.id, props.homework?.id);
  return <ScopedEditor key={scope} {...props} scope={scope} />;
}

function ScopedEditor({ prompt, config, userId, homework, cloudDraftsEnabled = false, scope }: WritingEditorProps & { scope: string }) {
  const router = useRouter();
  const [fontScale, setFontScale] = useState(1);
  const [essay, setEssay] = useState("");
  const [timeLeft, setTimeLeft] = useState(config.timeLimit * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftStatus, setDraftStatus] = useState<DeviceStatus>("ready");
  const connection = useWritingConnection();
  const wordCount = useMemo(() => essay.trim() ? essay.trim().split(/\s+/).length : 0, [essay]);
  const [writer] = useState(() => deviceWriter(
    scope,
    // Old practice copies included account, prompt and homework. Do not
    // interpret ambiguous colon-delimited keys as a different user's work.
    [userId, prompt.id, homework?.id ?? ""].some((part) => part.includes(":"))
      ? null : `averna_writing_draft_v1:${userId}:${prompt.id}:${homework?.id ?? "practice"}`,
    config.timeLimit * 60,
  ));
  const copy = useRef<DeviceCopy>({ essay: "", timeLeft: config.timeLimit * 60, attemptId: "" });
  const changed = useRef(false);
  const submitted = useRef(false);
  const inFlight = useRef(false);
  const active = useRef(false);
  const timer = useRef<number | null>(null);
  const maxWait = useRef<number | null>(null);

  const persist = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    if (maxWait.current !== null) window.clearTimeout(maxWait.current);
    timer.current = maxWait.current = null;
    if (!changed.current || submitted.current) return;
    const status = writer.save(copy.current);
    changed.current = status !== "saved";
    if (active.current) setDraftStatus(status);
  }, [writer]);

  const scheduleSave = () => {
    changed.current = true;
    setDraftStatus("saving");
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(persist, 400);
    if (maxWait.current === null) maxWait.current = window.setTimeout(persist, 3000);
  };

  useEffect(() => {
    active.current = true;
    const restored = writer.restore();
    copy.current = restored.copy ?? { essay: "", timeLeft: config.timeLimit * 60, attemptId: newAttemptId() };
    setEssay(copy.current.essay);
    setTimeLeft(copy.current.timeLeft);
    setIsTimerRunning(!!copy.current.essay.trim() && copy.current.timeLeft > 0);
    setDraftStatus(restored.status);
    if (copy.current.awaitingConfirmation) setError("The last submission was not confirmed. Submit again to check the same attempt.");
    setDraftLoaded(true);
    const visibility = () => { if (document.visibilityState === "hidden") persist(); };
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        persist();
      }
    };
    window.addEventListener("pagehide", persist);
    window.addEventListener("keydown", shortcut);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      active.current = false;
      window.removeEventListener("pagehide", persist);
      window.removeEventListener("keydown", shortcut);
      document.removeEventListener("visibilitychange", visibility);
      persist();
    };
  }, [writer, config.timeLimit, persist]);

  const accountDraft = useAccountDraft({
    enabled: cloudDraftsEnabled && draftLoaded && !homework,
    taskType: config.type, promptId: prompt.id, essay, timeLeft,
    attemptId: copy.current.attemptId,
    restore: (snapshot) => {
      if (inFlight.current || submitted.current) return;
      setIsTimerRunning(false);
      setError("");
      copy.current = { essay: snapshot.essay, timeLeft: Math.min(config.timeLimit * 60, snapshot.timeLeft), attemptId: snapshot.attemptId };
      setEssay(copy.current.essay);
      setTimeLeft(copy.current.timeLeft);
      changed.current = true;
      persist();
    },
  });

  useEffect(() => {
    if (!isTimerRunning || isSubmitting || resultId) return;
    const interval = window.setInterval(() => {
      const left = Math.max(0, copy.current.timeLeft - 1);
      copy.current.timeLeft = left;
      setTimeLeft(left);
      if (!left) setIsTimerRunning(false);
      // The practice timer does not need a storage transaction every second.
      changed.current = true;
      if (left % 10 === 0 && timer.current === null) persist();
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerRunning, isSubmitting, resultId, persist]);

  const handleTextChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (inFlight.current || submitted.current) return;
    const value = event.target.value;
    if (value === copy.current.essay) return;
    // A retry of the identical answer must reuse the submission id. An edited
    // answer after a lost response cannot be mistaken for the old response.
    if (copy.current.awaitingConfirmation) copy.current.attemptId = newAttemptId();
    copy.current.awaitingConfirmation = false;
    copy.current.essay = value;
    setEssay(value);
    setError("");
    if (value && timeLeft > 0) setIsTimerRunning(true);
    scheduleSave();
  };

  const handleSubmit = async () => {
    if (!draftLoaded || inFlight.current || submitted.current) return;
    if (wordCount < config.wordCount) {
      setError(`Write at least ${config.wordCount} words before submitting. Current: ${wordCount}.`);
      return;
    }
    if (navigator.onLine === false || connection === "offline") {
      persist();
      setError(OFFLINE_NOTICE);
      return;
    }
    inFlight.current = true;
    setIsSubmitting(true);
    setError("");
    copy.current.awaitingConfirmation = true;
    changed.current = true;
    persist(); // include the final keystroke even if the connection drops immediately
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 75_000);
    try {
      const response = await fetch("/api/learning/writing/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        signal: controller.signal,
        body: JSON.stringify({
          essay, taskType: config.type, prompt: prompt.prompt,
          timeSpent: config.timeLimit * 60 - timeLeft,
          submissionId: copy.current.attemptId, promptId: prompt.id,
          ...(homework ? { homeworkId: homework.id } : {}),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(typeof data?.error === "string" && data.error.trim()
          ? data.error : "Submission not confirmed. Keep this tab open and try again.");
        return;
      }
      if (typeof data?.testId !== "string" || !/^[a-zA-Z0-9_-]{1,160}$/.test(data.testId)) {
        setError("Submission not confirmed. Submit again to check the same attempt.");
        return;
      }
      submitted.current = true;
      writer.clear();
      if (!active.current) return;
      setResultId(data.testId);
      // Neither a cleanup failure nor delayed navigation makes a confirmed
      // attempt unsent. The result link stays usable in either case.
      try { accountDraft.clearSubmitted(copy.current.attemptId); } catch { /* best effort */ }
      router.push(`/learning/writing/result/${data.testId}`);
    } catch {
      if (!submitted.current && active.current) setError("Submission not confirmed. Check your connection and submit again.");
    } finally {
      window.clearTimeout(timeout);
      inFlight.current = false;
      if (active.current) setIsSubmitting(false);
    }
  };

  const locked = isSubmitting || !!resultId || !draftLoaded;
  const saveFailed = ["unavailable", "unreadable", "conflict"].includes(draftStatus);
  useLeaveGuard(!!essay && (saveFailed || isSubmitting) && !resultId);
  const connectivity = connection === "offline" ? "Offline · " : connection === "reconnected" ? "Back online · " : "";
  const taskNumber = config.type === "task1" ? 1 : 2;
  return (
    <ExamShell
      title="Averna CDI · Writing"
      itemLabel="tasks"
      reviewDescription={`Task ${taskNumber}: ${wordCount} words. Check your answer before submitting. The recommended minimum is ${config.wordCount} words.`}
      subtitle={`${prompt.title} · Task ${taskNumber} only · ${config.timeLimit} minutes`}
      remainingMs={timeLeft * 1000}
      parts={[{title: `Task ${taskNumber}`, numbers: [taskNumber]}]}
      activePart={0} onPartChange={() => {}}
      answered={new Set(essay.trim() ? [taskNumber] : [])} flagged={new Set()}
      current={taskNumber} onJump={() => document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Your essay"]')?.focus()}
      fontScale={fontScale} onFontScale={setFontScale}
      left={<div className="mx-auto max-w-3xl p-4 sm:p-6" style={{fontSize: `${fontScale}rem`}}>
        <h2 className="text-lg font-semibold text-white">Writing Task {taskNumber}</h2>
        <p className="mt-3 text-gray-300">
          You should spend about {config.timeLimit} minutes on this task.
          <L1Hint text={`You should spend about ${config.timeLimit} minutes on this task.`} fit="em" />
        </p>
        <p className="mt-4 whitespace-pre-line leading-relaxed text-gray-200">{prompt.prompt}</p>
        {/* The prompt's standard rubric sentences only; the topic stays English. */}
        <L1Hint text={writingInstructionText(prompt.prompt)} fit="em" />
        {/* Original supplied image: avoid transformations of exam diagrams. */}
        {prompt.imageUrl && <TaskImage src={prompt.imageUrl} />}
        {prompt.chart && <Task1Chart charts={prompt.chart} />}
        <p className="mt-4 text-gray-300">
          Write at least {config.wordCount} words.
          <L1Hint text={`Write at least ${config.wordCount} words.`} fit="em" />
        </p>
        {homework && <p className="mt-4 text-sm text-gray-300">Homework: {homework.title} · {formatDateTime(homework.due)}. {homework.rule}</p>}
      </div>}
      leftLabel={`Task ${taskNumber}`} rightLabel="Your answer"
      footerExtra={
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 text-xs text-gray-300 sm:px-4 sm:text-sm">
          <span className="font-semibold tabular-nums">Words: {wordCount}</span>
          <span role="status" aria-atomic="true" className={saveFailed && !resultId ? "text-amber-300" : ""}>
            {resultId ? <a className="font-semibold text-averna-neon underline" href={`/learning/writing/result/${resultId}`}>Submitted · View result</a>
              : isSubmitting ? "Submitting…" : connectivity + DEVICE_STATUS[draftStatus]}
          </span>
        </div>
      }
      onSubmit={handleSubmit} submitting={locked} submitLabel={resultId ? "Submitted" : "Submit"} exitHref={homework ? "/homework" : `/learning/writing/${config.type}`}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-white">Your answer · Task {taskNumber}</h2>
        {error && <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-sm text-amber-200">{error === OFFLINE_NOTICE && connection === "reconnected" ? "Not submitted. Press Submit to send your answer now." : error}</p>}
        {!isTimerRunning && timeLeft > 0 && !resultId && <p className="text-sm text-gray-400">The practice timer starts when you type.</p>}
        {timeLeft === 0 && <p role="status" className="text-sm text-amber-300">Time is up. This is practice: you can still submit for feedback.</p>}
        <Textarea value={essay} maxLength={20000} onChange={handleTextChange} onBlur={persist} placeholder="Write your answer here…" aria-label="Your essay" spellCheck={false} autoCorrect="off" autoCapitalize="off" className="min-h-[45dvh] resize-y text-base sm:min-h-[500px] border-white/20 bg-exam-bg leading-relaxed" style={{fontSize: `${fontScale}rem`}} disabled={locked} />
        <AccountDraftPanel draft={accountDraft} disabled={locked} />
      </div>
    </ExamShell>
  );
}

/** The supplied Task 1 chart, with a clear notice (not a broken-image icon) when it can't be loaded. */
function TaskImage({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <p role="alert" className="mt-5 rounded-lg border border-amber-300/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
        The chart for this task can&apos;t be loaded right now. Please choose another Task 1 or try again later.
      </p>
    );
  }
  // Original supplied image: avoid transformations of exam diagrams.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="Original Task 1 diagram" onError={() => setFailed(true)} className="mt-5 h-auto w-full rounded-lg border border-white/15 bg-white" />;
}
