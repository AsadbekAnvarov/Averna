"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, Check, Loader2 } from "lucide-react";

type Permission = NotificationPermission | "unavailable" | "checking";

const details: Record<Permission, string> = {
  checking: "Checking browser support…",
  unavailable: "Browser alerts aren’t supported here. You can still read notifications in Averna.",
  denied: "Blocked in this browser. Allow notifications in your browser’s settings for this site.",
  granted: "Alerts are on when Averna is open in the background. Turn them off in your browser’s site settings.",
  default: "Get alerts when Averna is open in the background on this device.",
};

export function BrowserAlerts() {
  const [permission, setPermission] = useState<Permission>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const refresh = useCallback(() => {
    setPermission(typeof window.Notification?.requestPermission === "function" ? window.Notification.permission : "unavailable");
    setError(false);
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);

  async function enable() {
    if (busy || permission !== "default") return;
    setBusy(true);
    setError(false);
    try {
      // A browser prompt must follow an intentional gesture, never a page visit.
      const result = await window.Notification.requestPermission();
      setPermission(result ?? window.Notification.permission);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 p-3 sm:px-4">
      <div className="flex min-w-0 flex-1 basis-52 items-start gap-3">
        <div aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand-ink">
          {permission === "granted" ? <Check className="h-5 w-5" /> : <BellRing className="h-5 w-5" />}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">Browser alerts</p>
          <p role="status" aria-atomic="true" className="mt-0.5 text-xs leading-5 text-ink-muted">
            {error ? "Could not request permission. Check your browser settings and try again." : details[permission]}
          </p>
        </div>
      </div>
      {permission === "default" && (
        <button
          type="button"
          disabled={busy}
          onClick={enable}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-averna-light focus-visible:ring-2 focus-visible:ring-brand-ink disabled:opacity-60 sm:w-auto"
        >
          {busy && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />}
          {busy ? "Waiting for browser…" : "Enable browser alerts"}
        </button>
      )}
    </div>
  );
}
