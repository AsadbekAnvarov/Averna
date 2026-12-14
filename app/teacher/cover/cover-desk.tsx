"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy, LockKeyhole } from "lucide-react";
import type { CoverPacket, CoverReply } from "@/lib/teacher/cover";
import { cn, formatDate, formatDateTime } from "@/lib/utils";

type Choice = { id: string; label: string };
type Props = {
  groups: { id: string; name: string }[];
  groupId: string;
  lessons: Choice[];
  homework: Choice[];
};

const field = "mt-1 block w-full min-w-0 rounded-xl border border-white/15 bg-averna-dark p-3 text-sm text-white placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-averna-cyan";
const button = "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-averna-primary px-4 py-2 text-sm font-semibold text-white hover:bg-averna-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-averna-cyan disabled:opacity-50";
const subtle = "min-h-[44px] rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-gray-200 hover:bg-white/10";
const time = (ms: number) => formatDateTime(new Date(ms)) + " (Tashkent)";

function Packet({ data }: { data: CoverPacket }) {
  return (
    <section className="space-y-4 rounded-2xl border border-averna-cyan/25 bg-averna-cyan/5 p-4 [overflow-wrap:anywhere]">
      <h2 className="font-semibold text-averna-cyan">{data.group} · {formatDate(data.lessonDate)}</h2>
      <dl className="space-y-4">
        <div><dt className="text-xs text-gray-400">Covered</dt><dd>{data.topic}</dd></div>
        <div><dt className="text-xs text-gray-400">Assigned</dt>
          <dd>{data.assignment ? data.assignment.title + " · due " + formatDateTime(data.assignment.due) + " (Tashkent)" : "No assignment included"}</dd>
        </div>
        <div><dt className="text-xs text-gray-400">Pick up from</dt><dd className="whitespace-pre-wrap">{data.resume}</dd></div>
      </dl>
    </section>
  );
}

function CopyCode({ code, label }: { code: string; label: string }) {
  const [message, setMessage] = useState("");
  return (
    <div>
      <label className="block text-sm text-gray-300">{label}
        <textarea readOnly rows={2} spellCheck={false} className={cn(field, "mb-2 break-all font-mono text-xs")} onFocus={(e) => e.target.select()} value={code} />
      </label>
      <button type="button" className={subtle} onClick={async () => {
        try { await navigator.clipboard.writeText(code); setMessage("Copied"); }
        catch { setMessage("Select the code above and copy it manually."); }
      }}>
        <Copy className="mr-2 inline h-4 w-4" aria-hidden />Copy code
      </button>
      <span role="status" className="ml-2 text-xs text-averna-cyan">{message}</span>
    </div>
  );
}

export function CoverDesk({ groupId, groups, homework, lessons }: Props) {
  const [receiving, setReceiving] = useState(!groups.length);
  const [result, setResult] = useState<CoverReply | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [pass, setPass] = useState("");

  useEffect(() => {
    if (!result) return;
    const until = result.kind === "preview" ? result.confirmBy : result.expiresAt;
    function expire() {
      setResult(null);
      setChecked(false);
      setError("This window has ended. Start again with a fresh code.");
    }
    const timer = setTimeout(expire, Math.max(0, until - Date.now()));
    window.addEventListener("pagehide", expire);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", expire);
    };
  }, [result]);

  async function request(command: object) {
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/teacher/cover", {
        method: "POST", headers: { "Content-Type": "application/json" },
        cache: "no-store", body: JSON.stringify(command),
      });
      const body = await response.json();
      if (!response.ok) { setError(body.error || "Check your code and try again."); return; }
      setResult(body); setChecked(false); setPass("");
    } catch {
      setError("Could not reach Averna. Please try again.");
    } finally { setBusy(false); }
  }

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void request({
      action: "preview", groupId, lessonId: form.get("lesson"), homeworkId: form.get("homework") || null,
      pairing: form.get("pairing"), resume: form.get("resume"), hours: Number(form.get("hours")),
    });
  }
  function reset(receive: boolean) {
    setReceiving(receive); setResult(null); setChecked(false); setError(""); setPass("");
  }

  return (
    <section className="glass rounded-2xl border border-white/10 p-4 text-sm text-white sm:p-6">
      <div className="mb-5 grid grid-cols-2 gap-2">
        {["Prepare cover", "I’m covering"].map((title, i) => (
          <button key={title} type="button" disabled={busy} aria-pressed={receiving === !!i}
            onClick={() => { if (receiving !== !!i) reset(!!i); }}
            className={receiving === !!i ? button : subtle}>{title}</button>
        ))}
      </div>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        {!receiving && result?.kind !== "pass" && (
          <div hidden={!!result}>
            <p className="mb-4 leading-relaxed text-gray-300">Ask your approved substitute to choose <strong>I’m covering</strong> and give you their pairing code privately.</p>
            <nav className="mb-4 flex flex-wrap gap-2" aria-label="Choose group">
              {groups.map((g) => <Link key={g.id} href={"/teacher/cover?group=" + encodeURIComponent(g.id)}
                aria-current={g.id === groupId ? "page" : undefined}
                className={cn("flex min-h-[40px] items-center rounded-xl border px-3 [overflow-wrap:anywhere]", g.id === groupId ? "border-averna-cyan/50 bg-averna-cyan/10 text-averna-cyan" : "border-white/10 text-gray-300")}>{g.name}</Link>)}
            </nav>
            {!lessons.length ? <p>{groups.length ? "Log a lesson in this group before preparing cover." : "No teaching groups assigned yet."}</p> : (
              <form onSubmit={preview} method="post" autoComplete="off" className="space-y-4">
                <label className="block">Lesson covered<select required name="lesson" defaultValue="" className={field}>
                  <option value="" disabled>Choose one lesson</option>
                  {lessons.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select></label>
                <label className="block">Group homework<select name="homework" defaultValue="" className={field}>
                  <option value="">Do not include homework</option>
                  {homework.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
                </select></label>
                <label className="block">Where did you stop?
                  <textarea required name="resume" maxLength={280} rows={3} className={field} placeholder="e.g. Continue at exercise 4, then compare paragraphs in pairs." />
                  <span className="mt-1 block text-xs text-gray-400">Leave out student names, marks, contacts and private notes.</span>
                </label>
                <label className="block">Substitute’s pairing code
                  <input required name="pairing" maxLength={4096} className={field} spellCheck={false} autoCapitalize="none" />
                </label>
                <label className="block">Access from preview<select className={field} name="hours" defaultValue="4">
                  {[1, 4, 8, 24].map((h) => <option key={h} value={h}>{h} {h === 1 ? "hour" : "hours"}</option>)}
                </select></label>
                <button type="submit" className={button}>Preview handoff</button>
              </form>
            )}
          </div>
        )}
        {receiving && result?.kind !== "opened" && (
          <>
            <p className="leading-relaxed text-gray-300">Give your pairing code only to the teacher you’re covering. They have 10 minutes to prepare a pass tied to this account.</p>
            {result?.kind === "pair" ? (
              <CopyCode code={result.code} label={"Pairing code · valid until " + time(result.expiresAt)} />
            ) : <button type="button" className={button} onClick={() => request({ action: "pair" })}>Create pairing code</button>}
            <form autoComplete="off" method="post" className="space-y-3 border-t border-white/10 pt-4" onSubmit={(e) => {
              e.preventDefault(); void request({ action: "open", pass });
            }}>
              <label className="block">Already have a lesson pass?
                <textarea className={field} value={pass} required rows={3} spellCheck={false} autoCapitalize="none" maxLength={4096} placeholder="Paste the lesson pass here" onChange={(e) => setPass(e.target.value)} />
              </label>
              <button type="submit" className={button}>Open lesson</button>
            </form>
          </>
        )}
        {result?.kind === "preview" && (
          <>
            <p>For <strong>{result.recipient}</strong> · Access ends {time(result.expiresAt)}</p>
            <Packet data={result.packet} />
            <p className="text-xs leading-relaxed text-gray-300">Only the details above are included. Confirm by {time(result.confirmBy)}. Nothing is sent automatically. Once shared, a pass cannot be recalled manually.</p>
            <label className="flex items-start gap-3 leading-relaxed">
              <input className="mt-0.5 h-5 w-5 shrink-0 accent-averna-primary" type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
              I authorize this teacher to cover the lesson and confirm that the preview contains no personal student details.
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} disabled={!checked} onClick={() => request({ action: "issue", confirmation: result.confirmation, checked })}>
                <Check className="h-4 w-4" aria-hidden />Create private pass
              </button>
              <button type="button" className={subtle} onClick={() => reset(false)}>Edit details</button>
            </div>
          </>
        )}
        {result?.kind === "pass" && (
          <>
            <p>Only <strong>{result.recipient}</strong> can open this lesson. Give them this code privately. Nothing has been sent.</p>
            <CopyCode code={result.code} label={"Lesson pass · expires " + time(result.expiresAt)} />
            <button type="button" className={subtle} onClick={() => reset(false)}>Close pass</button>
          </>
        )}
        {result?.kind === "opened" && (
          <>
            <Packet data={result.packet} />
            <p className="text-xs text-gray-300">Read-only · Access ends {time(result.expiresAt)}</p>
            <button type="button" className={subtle} onClick={() => reset(true)}>Close lesson</button>
          </>
        )}
      </fieldset>
      {error && <p role="alert" className="mt-4 text-amber-200">{error}</p>}
      {busy && <p role="status" className="mt-4 text-averna-cyan">Checking access…</p>}
      <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-gray-400">
        <LockKeyhole aria-hidden className="mr-1 inline h-4 w-4" />Read-only. No automatic messages or access to student records. Changing the shared lesson details or group owner invalidates access.
      </p>
    </section>
  );
}
