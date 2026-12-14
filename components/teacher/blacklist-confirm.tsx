"use client";

import { useState } from "react";
import { BLACKLIST_REASON_LIMIT, BLACKLIST_TITLE, blacklistNotice } from "@/lib/teacher/blacklist-copy";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function BlacklistConfirm({ studentId, name, action }: {
  studentId: string;
  name: string;
  action: (data: FormData) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  return (
    <details className="basis-full">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-xs text-gray-300 underline underline-offset-4">
        Conduct options
      </summary>
      <form action={action} className="mt-2 space-y-3 rounded-lg border border-red-500/30 p-3" aria-label={`Conduct flag for ${name}`}>
        <input type="hidden" name="studentId" value={studentId} />
        <label className="block text-sm font-medium text-white">
          Reason for the flag
          <Input
            name="reason" value={reason} maxLength={BLACKLIST_REASON_LIMIT} required
            onChange={e => { setReason(e.target.value); setConfirmed(false); }}
            className="mt-1 bg-background"
            placeholder="Describe what happened"
          />
        </label>
        {reason.trim() && (
          <div className="space-y-1 text-sm text-gray-300" aria-live="polite">
            <p>In-app message to {name}:</p>
            <p className="font-medium">{BLACKLIST_TITLE}</p>
            <p className="break-words">{blacklistNotice(reason.trim())}</p>
          </div>
        )}
        <label className="flex min-h-11 items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" name="confirm" value="notify" checked={confirmed} required
            disabled={!reason.trim()} onChange={e => setConfirmed(e.target.checked)} />
          Confirm the flag and this in-app message
        </label>
        <Button type="submit" size="sm" disabled={!confirmed || !reason.trim()} className="min-h-11" variant="destructive">
          Add conduct flag and notify
        </Button>
      </form>
    </details>
  );
}
