"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { CheckCircle2, Download, PencilLine } from "lucide-react";
import type { CreateHomeworkGroup } from "@/components/teacher/homework-create-form";
import { MANUAL, createPlan, homeworkDraft, label, type Pattern, type Plan } from "@/lib/lesson-workshop/plans";
import { validQuestion } from "@/lib/lesson-workshop/exit-ticket";
import { TicketDesk } from "./ticket-desk";
import { panel, primary, secondary } from "./live";

const Homework = dynamic(() => import("@/components/teacher/homework-create-form").then((m) => m.HomeworkCreateForm),
  { loading: () => <p role="status">Loading homework form…</p> });
const field = "mt-1 block min-h-11 w-full rounded-xl border border-white/15 bg-background/70 px-3 py-2 text-base leading-relaxed text-white focus-visible:ring-2 focus-visible:ring-averna-cyan";
const levels = ["Scaffold", "Standard", "Stretch"];
const steps = [
  ["goal", "Learning objective", 2],
  ["warmup", "Warm-up · 3 min", 3],
  ["first", "Task 1 · Model together · 5 min", 4],
  ["second", "Task 2 · Pair practice · 8 min", 5],
  ["key", "Teacher notes & answers", 3],
] as const;

function saveText(plan: Plan) {
  const body = [
    ...steps.map(([key, title]) => title + "\n" + plan[key]),
    "Exit ticket · 2 min\n" + plan.exit.prompt + "\n" + plan.exit.options.map((answer, i) => "ABC"[i] + ". " + answer).join("\n")
      + "\nKey: " + "ABC"[plan.exit.correctIndex],
    ...plan.versions.map((text, index) => "Teacher copy · " + levels[index] + "\n" + text),
  ].join("\n\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "averna-teacher-lesson.txt";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Field({ title, value, change, locked, rows = 3, limit = 2500 }: {
  title: string; value: string; change: (value: string) => void; locked: boolean; rows?: number; limit?: number;
}) {
  return <label className="block min-w-0 text-sm font-semibold text-gray-200">{title}
    <textarea className={field + " resize-y font-normal read-only:border-transparent read-only:bg-white/5"}
      value={value} onChange={(event) => change(event.target.value)} readOnly={locked} rows={rows} maxLength={limit} />
  </label>;
}

export function LessonWorkshop({ group, patterns, enabled }: {
  group: CreateHomeworkGroup; patterns: Pattern[] | null; enabled: boolean;
}) {
  const focuses = [...(patterns ?? []), ...MANUAL.filter((f) => !patterns?.some((p) => label(f) === label(p)))];
  const [index, setIndex] = useState(0);
  const focus = focuses[index];
  const [plan, setPlan] = useState(() => createPlan(focus));
  const [version, setVersion] = useState(1);
  const [approved, setApproved] = useState(false);
  const [assign, setAssign] = useState(false);
  const [dirty, setDirty] = useState(false);
  const exit = plan.exit;
  const change = (data: Partial<Plan>) => { setDirty(true); setPlan({ ...plan, ...data }); };
  const complete = steps.every(([key]) => plan[key].trim()) && plan.versions.every((v) => v.trim()) && validQuestion(exit);
  useEffect(() => {
    if (!dirty && !assign) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, assign]);
  const choose = (i: number) => {
    if (i === index || (dirty && !window.confirm("Replace these edits with a new lesson draft?"))) return;
    setIndex(i);
    setPlan(createPlan(focuses[i]));
    setVersion(1);
    setDirty(false);
  };

  return <div className="space-y-5 text-gray-100">
    <section className={panel + " space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="min-w-0 break-words text-lg font-semibold text-white">{group.name} · Lesson focus</h2>
        <span className="text-xs font-semibold uppercase tracking-wider text-averna-cyan">{patterns?.[index] ? "Group evidence" : "Manual focus"}</span>
      </div>
      {patterns?.length ? <>
        <p className="text-sm text-gray-300">Most shared errors in each learner’s last four Reading or Listening attempts over 28 days. Counts include blank answers.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {patterns.map((p, i) => <button key={label(p)} type="button" disabled={approved} aria-pressed={index === i}
            onClick={() => choose(i)} className={"rounded-xl border p-3 text-left focus-visible:ring-2 focus-visible:ring-averna-neon " +
              (index === i ? "border-averna-neon bg-averna-neon/10" : "border-white/10 hover:bg-white/5")}>
            <span className="block font-semibold text-white">{label(p)}</span>
            <span className="mt-1 block text-sm text-gray-300">{p.learners} students affected · {p.missed} misses in {p.attempts} graded items</span>
          </button>)}
        </div>
      </> : <p className="text-sm text-gray-300">{patterns === null ? "Group data could not be loaded." : "No shared signal yet. A focus needs four graded items and misses by at least two students."} Choose a practice example below.</p>}
      <label className="block text-sm text-gray-300">Skill and task type
        <select className={field + " bg-background"} disabled={approved} value={index} onChange={(e) => choose(Number(e.target.value))}>
          {focuses.map((f, i) => <option key={label(f)} value={i}>{label(f)}{patterns?.[i] ? " · Group" : ""}</option>)}
        </select>
      </label>
    </section>
    <section className={panel + " space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-white">18-minute lesson</h2>
        <span className="inline-flex items-center gap-2 text-sm text-averna-neon">
          {approved ? <CheckCircle2 className="h-4 w-4" /> : <PencilLine className="h-4 w-4" />}
          {approved ? "Approved in this tab" : "Editable draft"}
        </span>
      </div>
      <p className="text-sm text-gray-300">These are new examples, not student answers. Review the key and adapt the three versions separately if you change the task.</p>
      {steps.map(([key, title, rows]) => <Field key={key} title={title} value={plan[key]} change={(v) => change({ [key]: v })} locked={approved} rows={rows} />)}
    </section>
    <section className={panel + " space-y-4"}>
      <h2 className="text-lg font-semibold text-white">One objective, three versions</h2>
      <p className="text-sm text-gray-300">Only you see these labels. Each version uses the same objective. Choose one to review or adapt.</p>
      <div role="group" aria-label="Teacher-only versions" className="flex flex-wrap gap-2">
        {levels.map((name, i) => <button className={secondary + (version === i ? " border-averna-neon bg-averna-neon/10" : "")} key={name}
          aria-pressed={version === i} type="button" onClick={() => setVersion(i)} disabled={assign}>{name}</button>)}
      </div>
      <p className="break-words font-medium text-averna-cyan">{plan.goal}</p>
      <Field title="Student instructions" rows={7} locked={approved} value={plan.versions[version]}
        change={(v) => change({ versions: plan.versions.map((text, i) => i === version ? v : text) })} />
    </section>
    <section id="exit-ticket" className={panel + " scroll-mt-20 space-y-4"}>
      <h2 className="text-lg font-semibold text-white">Exit check · 2 min</h2>
      <Field title="Question" locked={approved} limit={800} value={exit.prompt} change={(v) => change({ exit: { ...exit, prompt: v } })} />
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm text-gray-300">Select the correct answer for the teacher key.</legend>
        {exit.options.map((text, i) => <div className="flex items-center gap-2" key={i}>
          <label className="flex min-h-11 min-w-14 items-center gap-2 font-semibold">
            <input className="h-5 w-5" type="radio" name="key" checked={exit.correctIndex === i} disabled={approved}
              onChange={() => change({ exit: { ...exit, correctIndex: i } })} />{"ABC"[i]}
          </label>
          <input className={field} value={text} aria-label={"Option " + "ABC"[i]} readOnly={approved} maxLength={200}
            onChange={(e) => change({ exit: { ...exit, options: exit.options.map((v, n) => n === i ? e.target.value : v) } })} />
        </div>)}
      </fieldset>
      {!enabled && <p className="text-sm text-gray-300">Use this question in class. Live responses are not enabled at this centre yet.</p>}
    </section>
    <section className={panel + " space-y-3"}>
      {approved ? <>
        <p role="status" className="font-semibold text-averna-neon">Approved for {group.name}. No homework or messages sent.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} onClick={() => { saveText(plan); setDirty(false); }}><Download className="mr-1 inline h-4 w-4" /> Download teacher copy</button>
          <button type="button" className={secondary} disabled={assign} onClick={() => setApproved(false)}>Edit lesson</button>
          <button type="button" className={primary} aria-expanded={assign} onClick={() => {
            if (!assign || window.confirm("Close the homework form and discard its changes?")) setAssign(!assign);
          }}>{assign ? "Close homework form" : "Review selected version as homework"}</button>
        </div>
        {assign && <>
          <p className="text-sm text-gray-300">This sends one version to the whole group only when you confirm Set homework. Download your lesson first if you want to keep it.</p>
          <Homework groups={[group]} defaultGroupIds={[group.id]} defaultMode="classic" classicDraft={homeworkDraft(focus, plan, version)} />
        </>}
      </> : <>
        <p className="text-sm text-gray-300">Approval keeps a teacher copy in this tab only. It does not log a lesson or contact students.</p>
        {!complete && <p role="alert" className="text-sm text-amber-200">Complete each field, all three versions and three different answers before approval.</p>}
        <button type="button" disabled={!complete} className={primary} onClick={() => setApproved(true)}>Approve lesson</button>
      </>}
    </section>
    <TicketDesk enabled={enabled} group={group} question={approved ? exit : null} />
  </div>;
}
