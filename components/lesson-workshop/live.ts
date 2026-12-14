"use client";
import { useCallback, useEffect, useState } from "react";

export const panel = "av-panel min-w-0 rounded-2xl border border-white/10 p-4 sm:p-6";
export const secondary = "min-h-11 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-gray-100 hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-averna-cyan disabled:opacity-50";
export const primary = "min-h-11 rounded-xl bg-averna-primary px-4 py-2 text-sm font-semibold text-white hover:bg-averna-light focus-visible:ring-2 focus-visible:ring-averna-neon disabled:opacity-50";

export function useLiveQuery<T>(url: string | null, poll: (data: T) => boolean) {
  const [snapshot, setSnapshot] = useState<{ data: T; started: number } | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((r) => r + 1), []);
  useEffect(() => {
    if (!url) return;
    const endpoint = url;
    let controller: AbortController | null = null;
    let timer: number | undefined;
    let disposed = false;
    const run = async () => {
      if (disposed || document.hidden || controller) return;
      window.clearTimeout(timer);
      controller = new AbortController();
      const timeout = window.setTimeout(() => controller?.abort(), 12000);
      const started = Date.now();
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error();
        const data = await response.json() as T;
        if (disposed) return;
        const again = poll(data);
        setSnapshot({ data, started });
        setError("");
        if (again) timer = window.setTimeout(run, 5000);
      } catch {
        if (!disposed) {
          setError("Live updates paused. Refresh to check the latest status.");
          setSnapshot(null);
        }
      } finally {
        window.clearTimeout(timeout);
        controller = null;
      }
    };
    const check = () => { if (!document.hidden) void run(); };
    check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [url, revision, poll]);
  return { snapshot, error, refresh };
}

// The countdown is a conservative hint based on the server's remaining
// duration and request start. Postgres, not the browser, closes each vote.
export function useSecondsLeft(end: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!end) return;
    setNow(Date.now());
    const tick = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= end) window.clearInterval(tick);
    }, 500);
    return () => window.clearInterval(tick);
  }, [end]);
  return Math.max(0, Math.min(120, Math.ceil((end - now) / 1000)));
}

export function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export async function post(url: string, data: object, field: "opened" | "recorded", id: string) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
      body: JSON.stringify(data), signal: controller.signal,
    });
    const result = await res.json().catch(() => null);
    if (res.status === 201 && result?.[field] === id) return "";
    if (!res.ok && typeof result?.error === "string") return result.error;
  } catch { /* A timeout is not proof that the server recorded anything. */ }
  finally { window.clearTimeout(timer); }
  return "Not confirmed. Refresh to check before trying again.";
}
