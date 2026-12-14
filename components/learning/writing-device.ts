"use client";

import { useEffect, useState } from "react";

/** A browser connection signal is a hint; it is never a server acknowledgement. */
export function useWritingConnection() {
  const [connection, setConnection] = useState<"online" | "offline" | "reconnected">("online");
  useEffect(() => {
    const offline = () => setConnection("offline");
    const online = () => setConnection("reconnected");
    if (navigator.onLine === false) offline();
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, []);
  return connection;
}

/** A private scope, not a submission id. Never send this key to the grading API. */
export function writingPaperKey(owner: string, first: string, second: string, attempt: string, homework?: string) {
  return JSON.stringify([owner, first, second, attempt, homework ?? null]);
}

export function writingDeviceKey(owner: string, task: string, prompt: string, homework?: string) {
  return "averna_writing_draft_v2:" + JSON.stringify([owner, task, prompt, homework ?? null]);
}

export type DeviceCopy = {
  essay: string;
  timeLeft: number;
  attemptId: string;
  awaitingConfirmation?: boolean;
};

export type DeviceStatus = "ready" | "saving" | "saved" | "restored" | "unavailable" | "conflict" | "unreadable";

export const DEVICE_STATUS: Record<DeviceStatus, string> = {
  ready: "Drafts save on this device",
  saving: "Saving on this device…",
  saved: "Saved on this device",
  restored: "Restored from this device",
  unavailable: "Not saved on this device. Keep this tab open and copy your text.",
  conflict: "Another tab changed this draft. Copy your text before leaving.",
  unreadable: "The previous draft could not be read. Copy your text before leaving.",
};

function parseCopy(raw: string, limit: number): DeviceCopy | null {
  try {
    const value: unknown = JSON.parse(raw);
    const draft = value as Partial<DeviceCopy> | null;
    if (!draft || typeof draft.essay !== "string" || draft.essay.length > 20000
      || typeof draft.attemptId !== "string" || !/^[A-Za-z0-9_-]{8,80}$/.test(draft.attemptId)
      || typeof draft.timeLeft !== "number" || !Number.isFinite(draft.timeLeft)) return null;
    return {
      essay: draft.essay, attemptId: draft.attemptId, awaitingConfirmation: draft.awaitingConfirmation === true,
      timeLeft: Math.floor(Math.max(0, Math.min(limit, draft.timeLeft))),
    };
  } catch { return null; }
}

/**
 * Compare the last value read/written by this editor before changing storage.
 * This protects a newer edit from another tab while a submission is in flight.
 * Never adopt an old full-exam key: it was not scoped to the signed-in account.
 */
export function deviceWriter(key: string, legacy: string | null, limit: number) {
  let previous: string | null = null;
  let usable = false;
  return {
    restore(): { copy?: DeviceCopy; status: DeviceStatus } {
      try {
        previous = localStorage.getItem(key);
        const old = previous === null && legacy ? localStorage.getItem(legacy) : null;
        const raw = previous ?? old;
        if (raw === null) { usable = true; return { status: "ready" }; }
        const copy = parseCopy(raw, limit);
        if (!copy) return { status: "unreadable" };
        usable = true;
        if (old !== null && legacy) {
          // Migrate the existing account + prompt + homework keyed practice draft only
          // after the copy is durable; never destroy the original on a quota error.
          try {
            localStorage.setItem(key, raw);
            previous = raw;
            if (localStorage.getItem(legacy) === old) localStorage.removeItem(legacy);
          } catch { return { copy, status: "unavailable" }; }
        }
        return { copy, status: "restored" };
      } catch { return { status: "unavailable" }; }
    },
    save(copy: DeviceCopy): DeviceStatus {
      if (!usable) return "unavailable";
      try {
        if (localStorage.getItem(key) !== previous) return "conflict";
        const next = JSON.stringify(copy);
        if (next !== previous) localStorage.setItem(key, next);
        previous = next;
        return "saved";
      } catch { return "unavailable"; }
    },
    clear() {
      try {
        if (usable && previous !== null && localStorage.getItem(key) === previous) localStorage.removeItem(key);
      } catch { /* A confirmed submission is still valid even if local cleanup fails. */ }
    },
  };
}
