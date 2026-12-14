"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, X } from "lucide-react";

interface Notif { id: string; title: string; message: string; link: string | null; type: string }

/**
 * Polls for unread notifications and shows a toast for any new ones.
 * Native notifications are opt-in in Settings, never requested on mount.
 */
export function LiveNotifications() {
  const router = useRouter();
  const [toasts, setToasts] = useState<Notif[]>([]);
  const seen = useRef<Set<string>>(new Set());
  const firstRun = useRef(true);

  useEffect(() => {
    let active = true;
    let running = false;
    const connection = new AbortController();
    const toastTimers = new Set<ReturnType<typeof setTimeout>>();
    const hasNativePermission = () =>
      "Notification" in window && Notification.permission === "granted";

    const poll = async () => {
      if (!active || running || (document.hidden && !hasNativePermission())) return;
      running = true;
      try {
        const res = await fetch("/api/notifications/recent", {
          signal: connection.signal,
          cache: "no-store",
        });
        if (!active || !res.ok) return;
        const data = await res.json();
        if (!active) return;
        const items: Notif[] = data.items ?? [];

        if (firstRun.current) {
          // Seed seen set without toasting the backlog
          items.forEach((n) => seen.current.add(n.id));
          firstRun.current = false;
          return;
        }

        const fresh = items.filter((n) => !seen.current.has(n.id));
        fresh.forEach((n) => seen.current.add(n.id));
        if (fresh.length > 0) {
          setToasts((t) => [...fresh, ...t].slice(0, 4));
          // Native notification when tab hidden
          if (document.hidden && hasNativePermission()) {
            fresh.forEach((n) => {
              try { new Notification(n.title, { body: n.message, icon: "/logo.png" }); } catch {}
            });
          }
          // Auto-dismiss toasts after 6s
          fresh.forEach((n) => {
            const timer = setTimeout(() => {
              toastTimers.delete(timer);
              if (active) setToasts((t) => t.filter((x) => x.id !== n.id));
            }, 6000);
            toastTimers.add(timer);
          });
        }
      } catch {
        // Network failure or navigation: retry on the next interval.
      } finally {
        running = false;
      }
    };

    const onVisibility = () => { if (!document.hidden) void poll(); };
    void poll();
    const id = setInterval(poll, 20000);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      connection.abort();
      clearInterval(id);
      toastTimers.forEach(clearTimeout);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const dismiss = (id: string) => setToasts((t) => t.filter((x) => x.id !== id));
  const open = (n: Notif) => { dismiss(n.id); if (n.link) router.push(n.link); };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-[calc(4.5rem+env(safe-area-inset-top))] lg:top-4 right-[max(1rem,env(safe-area-inset-right))] z-[120] space-y-2 w-[88vw] max-w-sm">
      {toasts.map((n) => (
        <div
          key={n.id}
          className="glass-strong border border-averna-neon/40 rounded-xl p-3 shadow-neon-green animate-fade-in flex items-start gap-3 cursor-pointer"
          onClick={() => open(n)}
        >
          <Bell className="h-5 w-5 text-averna-neon shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-white font-semibold text-sm truncate">{n.title}</p>
            <p className="text-gray-300 text-xs">{n.message}</p>
          </div>
          <button type="button" aria-label="Dismiss notification" onClick={(e) => { e.stopPropagation(); dismiss(n.id); }} className="text-gray-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
