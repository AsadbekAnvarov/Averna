"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DASH_CARD } from "@/components/ui/dash-row";
import { Button } from "@/components/ui/button";
import { Megaphone, Send, CheckCircle2, Loader2 } from "lucide-react";

interface GroupOption {
  id: string;
  name: string;
  count: number;
}

/** Confirm the group and exact message before invoking the existing broadcast. */
export function GroupBroadcast({ groups }: { groups: GroupOption[] }) {
  const id = useId();
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const groupControl = useRef<HTMLSelectElement>(null);
  const [groupId, setGroupId] = useState("");
  const [message, setMessage] = useState("");
  const [review, setReview] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [sentCount, setSentCount] = useState(0);

  const selected = groups.find(g => g.id === groupId);
  const ready = !!selected && selected.count > 0 && message.trim().length > 0;
  const busy = status === "sending";

  useEffect(() => {
    if (review) previewHeading.current?.focus();
  }, [review]);

  const send = async () => {
    if (!review || !ready || !selected || busy) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/teacher/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId: selected.id, message: message.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setSentCount(data.sent ?? 0);
      setStatus("sent");
      setMessage("");
      setGroupId("");
      setReview(false);
    } catch {
      setStatus("error");
    }
  };

  return (
    <Card className={`${DASH_CARD} glass border-line`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-ink">
          <Megaphone className="h-5 w-5 text-brand-ink" aria-hidden /> Message a Group
        </CardTitle>
      </CardHeader>
      <CardContent>
        {groups.length === 0 ? (
          <p className="text-sm text-ink-muted">You have no groups to message yet.</p>
        ) : (
          <div className="space-y-3">
            {!review ? (
              <>
                <div className="space-y-1.5">
                  <label htmlFor={`${id}-group`} className="block text-sm font-medium text-ink">Group</label>
                  <select
                    ref={groupControl}
                    id={`${id}-group`}
                    value={groupId}
                    onChange={e => { setGroupId(e.target.value); setStatus("idle"); }}
                    className="min-h-11 w-full rounded-md border border-input bg-background/60 px-3 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink"
                  >
                    <option value="">Choose a group</option>
                    {groups.map(g => (
                      <option key={g.id} value={g.id} className="bg-background" disabled={!g.count}>
                        {g.name} ({g.count} students)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor={`${id}-message`} className="block text-sm font-medium text-ink">Message</label>
                  <textarea
                    id={`${id}-message`}
                    value={message}
                    onChange={e => { setMessage(e.target.value); setStatus("idle"); }}
                    maxLength={1000}
                    rows={3}
                    aria-describedby={`${id}-length`}
                    className="w-full resize-y rounded-md border border-input bg-background/60 px-3 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span id={`${id}-length`} className="text-xs tabular-nums text-ink-muted">{message.length}/1000 characters</span>
                  <Button type="button" onClick={() => { setReview(true); setStatus("idle"); }} disabled={!ready} className="min-h-11">
                    Review message
                  </Button>
                </div>
              </>
            ) : (
              <div className="space-y-3 rounded-xl border border-line bg-white/5 p-3">
                <div className="space-y-1">
                  <h4 ref={previewHeading} tabIndex={-1} className="text-sm font-semibold text-ink">Check before sending</h4>
                  <p className="break-words text-sm text-ink-soft">To {selected?.name} ({selected?.count} students)</p>
                </div>
                <p className="whitespace-pre-wrap break-words rounded-lg border border-line p-3 text-sm text-ink">{message.trim()}</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={() => { setReview(false); setStatus("idle"); requestAnimationFrame(() => groupControl.current?.focus()); }} disabled={busy} variant="outline" className="min-h-11">
                    Edit message
                  </Button>
                  <Button type="button" onClick={send} disabled={busy || !ready} className="min-h-11">
                    {busy ? <Loader2 className="mr-2 h-4 w-4 motion-safe:animate-spin" aria-hidden /> : <Send className="mr-2 h-4 w-4" aria-hidden />}
                    {busy ? "Sending…" : "Send to this group"}
                  </Button>
                </div>
              </div>
            )}
            {status === "sent" && <p role="status" className="flex items-center gap-2 text-sm text-brand-ink"><CheckCircle2 className="h-4 w-4" aria-hidden /> Sent to {sentCount} {sentCount === 1 ? "student" : "students"}.</p>}
            {status === "error" && <p role="alert" className="text-sm text-red-400">The message could not be sent. Check the preview before you retry.</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
