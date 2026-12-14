"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";

// Never import the old device-wide key: we cannot tell which learner owned it.
export function examDateKey(userId: string) {
  return `averna_exam_date_v2:${userId}`;
}

const CHANGED = "averna-exam-date-changed";

export function storeExamDate(userId: string, next: string): boolean {
  if (!userId) return false;
  const key = examDateKey(userId);
  try {
    if (next) localStorage.setItem(key, next);
    else localStorage.removeItem(key);
    // The native storage event only reaches other tabs. Refresh Today and
    // the forecast immediately when the wizard or a sibling card saves.
    window.dispatchEvent(new CustomEvent(CHANGED, { detail: key }));
    return true;
  } catch {
    return false;
  }
}

export function useExamDate(): [string | null, (date: string) => void, boolean] {
  const { data } = useSession();
  const owner = data?.user?.id ?? "";
  const [snapshot, setSnapshot] = useState<{ owner: string; date: string | null } | null>(null);

  useEffect(() => {
    if (!owner) {
      setSnapshot(null);
      return;
    }
    const key = examDateKey(owner);
    const read = () => {
      try {
        setSnapshot({ owner, date: localStorage.getItem(key) || null });
      } catch {
        setSnapshot({ owner, date: null });
      }
    };
    const otherTab = (event: StorageEvent) => {
      if (event.key === key || event.key === null) read();
    };
    const thisTab = (event: Event) => {
      if ((event as CustomEvent<string>).detail === key) read();
    };
    read();
    window.addEventListener("storage", otherTab);
    window.addEventListener(CHANGED, thisTab);
    return () => {
      window.removeEventListener("storage", otherTab);
      window.removeEventListener(CHANGED, thisTab);
    };
  }, [owner]);

  const save = useCallback((next: string) => {
    if (!owner) return;
    if (!storeExamDate(owner, next)) setSnapshot({ owner, date: next || null });
  }, [owner]);

  // Hide the old date immediately, even before effects run on an account switch.
  const loaded = !!owner && snapshot?.owner === owner;
  return [loaded ? snapshot.date : null, save, loaded];
}
