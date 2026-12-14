"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { RosterPage, RosterRequest } from "@/app/admin/dashboard/roster";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Trash2, Snowflake, Search, Mic, X } from "lucide-react";

export interface RosterStudent {
  id: string;
  name: string | null;
  email: string;
  /** Sign-in username, when the student has chosen one. */
  username?: string | null;
  level: string | null;
  groupId: string | null;
  blacklisted: boolean;
}

export interface RosterGroup {
  id: string;
  name: string;
  teacherName: string | null;
}

type Action = (formData: FormData) => void | Promise<void>;

type SortKey = RosterRequest["sort"];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "name", label: "Ism (A–Z)" },
  { value: "level", label: "Daraja" },
  { value: "group", label: "Guruh" },
  { value: "status", label: "Holat" },
];

/** Queries are applied to the full roster, not just the visible page. */
export function StudentRoster({
  initial,
  pendingOnly,
  loadPage,
  groups,
  levels,
  enrollAction,
  deleteAction,
  freezeAction,
  emptyText,
}: {
  initial: RosterPage;
  pendingOnly: boolean;
  loadPage: (request: RosterRequest) => Promise<RosterPage>;
  groups: RosterGroup[];
  levels: string[];
  enrollAction: Action;
  deleteAction: Action;
  freezeAction: Action;
  emptyText: string;
}) {
  const [q, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const setQ = (value: string) => { setQuery(value.slice(0, 120)); setPage(1); };
  const [sort, setSort] = useState<SortKey>("name");
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SR =
      (typeof window !== "undefined" &&
        ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) ||
      null;
    setVoiceSupported(!!SR);
  }, []);

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    recognitionRef.current = rec;
    rec.lang = "uz-UZ";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      const text = e.results?.[0]?.[0]?.transcript ?? "";
      if (text) setQ(text.trim());
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const stopVoice = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  };

  const query = q.trim().toLowerCase();
  useEffect(() => {
    setError(false);
    if (!query && sort === "name" && page === 1) {
      setData(initial);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const result = await loadPage({ pendingOnly, q: query, sort, page });
        if (cancelled) return;
        // Revalidation after a delete or enrolment can remove the final page.
        const last = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page > last) setPage(last);
        else setData(result);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, query ? 250 : 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [loadPage, initial, pendingOnly, page, query, sort, retry]);

  const showSearch = initial.total > 6 || !!q || sort !== "name" || page > 1;
  const pageCount = Math.max(1, Math.ceil(data.total / data.pageSize));
  const pager = "min-h-11 rounded-lg border border-white/15 px-3 text-sm font-medium text-white hover:bg-white/5 disabled:opacity-40";

  return (
    <div className="space-y-3">
      {showSearch && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              aria-label={pendingOnly ? "Yangi oʻquvchilarni qidirish" : "Barcha oʻquvchilarni qidirish"}
              maxLength={120}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ism, email yoki @login boʻyicha qidirish…"
              className="w-full rounded-lg border border-white/10 bg-background/60 pl-9 pr-8 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-averna-cyan"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                title="Tozalash"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {voiceSupported && (
            <button
              type="button"
              onClick={listening ? stopVoice : startVoice}
              title={listening ? "Tinglashni toʻxtatish" : "Ovoz bilan qidirish"}
              className={`h-9 w-9 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                listening
                  ? "border-red-400/50 bg-red-400/15 text-red-300 animate-pulse"
                  : "border-white/10 bg-white/5 text-gray-400 hover:text-averna-cyan hover:border-averna-cyan/40"
              }`}
            >
              <Mic className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {showSearch && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] uppercase tracking-wider text-gray-500 shrink-0">Saralash:</span>
          <div className="inline-flex rounded-lg border border-white/10 bg-white/5 p-0.5">
            {SORT_OPTIONS.map((o) => {
              const active = sort === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => { setSort(o.value); setPage(1); }}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    active ? "bg-averna-cyan/20 text-averna-cyan" : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <p role="status" className="py-3 text-sm text-gray-300">Oʻquvchilar yuklanmoqda…</p>
      ) : error ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-300">
          Roʻyxatni yuklab boʻlmadi.
          <button type="button" className={pager} onClick={() => setRetry((n) => n + 1)}>Qayta urinish</button>
        </div>
      ) : data.students.length === 0 ? (
        <p role="status" className="text-gray-400 text-sm">{query ? "Hech narsa topilmadi." : emptyText}</p>
      ) : (
        <div className="space-y-2">
          {(pageCount > 1 || query) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span role="status" className="text-sm text-gray-300">
                {data.total} ta natija{pageCount > 1 && ` · ${page} / ${pageCount}`}
              </span>
              {pageCount > 1 && (
                <div className="flex gap-2">
                  <button type="button" className={pager} disabled={page <= 1} onClick={() => setPage(page - 1)}>Oldingi</button>
                  <button type="button" className={pager} disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Keyingi</button>
                </div>
              )}
            </div>
          )}
          {data.students.map((s) => (
            <StudentRow
              key={JSON.stringify([s.id, s.groupId, s.level])}
              s={s}
              groups={groups}
              levels={levels}
              enrollAction={enrollAction}
              deleteAction={deleteAction}
              freezeAction={freezeAction}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StudentRow({
  s,
  groups,
  levels,
  enrollAction,
  deleteAction,
  freezeAction,
}: {
  s: RosterStudent;
  groups: RosterGroup[];
  levels: string[];
  enrollAction: Action;
  deleteAction: Action;
  freezeAction: Action;
}) {
  // A level that isn't one of the options (set elsewhere, e.g. an older placement result) stays
  // selectable and selected, so saving the row never clears it.
  const otherLevel = s.level && !levels.includes(s.level) ? s.level : null;
  return (
    <form
      action={enrollAction}
      className="flex flex-col md:flex-row md:items-center gap-2 p-3 rounded-lg bg-white/5 border border-white/10 transition-colors hover:border-averna-cyan/30"
    >
      <input type="hidden" name="studentId" value={s.id} />
      <div className="md:w-56 min-w-0">
        <p className="text-white font-medium truncate flex items-center gap-1.5">
          <span className="truncate">{s.name ?? "Nomsiz"}</span>
          {s.blacklisted && (
            <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full border border-averna-cyan/40 bg-averna-cyan/10 text-averna-cyan">
              Muzlatilgan
            </span>
          )}
        </p>
        <p className="text-xs text-gray-400 truncate">
          {s.username ? `@${s.username} · ` : ""}
          {s.email}
        </p>
      </div>
      <select
        aria-label={`Daraja: ${s.name || s.email}`}
        name="level"
        defaultValue={s.level ?? ""}
        className="rounded-md border border-input bg-background/60 px-2 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-averna-purple md:flex-1"
      >
        <option value="" className="bg-averna-dark">— Daraja —</option>
        {otherLevel && (
          <option value={otherLevel} className="bg-averna-dark">{otherLevel}</option>
        )}
        {levels.map((l) => (
          <option key={l} value={l} className="bg-averna-dark">{l}</option>
        ))}
      </select>
      {s.groupId ? (
        <div className="flex items-center justify-between gap-2 md:flex-1">
          <input type="hidden" name="groupId" value={s.groupId} />
          <span className="truncate text-sm text-gray-300">{groups.find((g) => g.id === s.groupId)?.name ?? "Biriktirilgan"}</span>
          <Link href={`/admin/change-control?student=${encodeURIComponent(s.id)}`} className="inline-flex min-h-11 shrink-0 items-center rounded-md px-2 text-sm text-study-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-neon">Koʻchirish</Link>
        </div>
      ) : <select
        aria-label={`Guruh: ${s.name || s.email}`}
        name="groupId"
        defaultValue={s.groupId ?? ""}
        className="rounded-md border border-input bg-background/60 px-2 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-averna-cyan md:flex-1"
      >
        <option value="" className="bg-averna-dark">— Biriktirilmagan —</option>
        {groups.map((g) => (
          <option key={g.id} value={g.id} className="bg-averna-dark">
            {g.name}{g.teacherName ? ` · ${g.teacherName}` : ""}
          </option>
        ))}
      </select>}
      <Button type="submit" size="sm" className="neon-button bg-averna-primary hover:bg-averna-light">
        Saqlash
      </Button>
      <button
        type="submit"
        formAction={freezeAction}
        title={s.blacklisted ? "Muzlashdan chiqarish" : "Muzlatish"}
        className={`h-9 w-9 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
          s.blacklisted
            ? "border-averna-cyan/40 bg-averna-cyan/15 text-averna-cyan hover:bg-averna-cyan/25"
            : "border-white/10 bg-white/5 text-gray-400 hover:text-averna-cyan hover:border-averna-cyan/40"
        }`}
      >
        <Snowflake className="h-4 w-4" />
      </button>
      <ConfirmButton
        formAction={deleteAction}
        message={`${s.name ?? "Ushbu oʻquvchi"}ni va uning barcha maʼlumotlarini (topshiriqlar, baholar, ballar, toʻlovlar) butunlay oʻchirasizmi? Bu uning hisobini ham oʻchiradi va qaytarib boʻlmaydi.`}
        title="Oʻquvchini oʻchirish"
        className="h-9 w-9 shrink-0 rounded-md border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
      >
        <Trash2 className="h-4 w-4" />
      </ConfirmButton>
    </form>
  );
}
