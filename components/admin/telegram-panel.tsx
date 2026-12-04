"use client";

/**
 * Admin → Telegram (Uzbek UI): configuration and bot status, linked chats,
 * daily runs, "Webhookni oʻrnatish" and "Test xabar yuborish".
 * Talks to /api/admin/telegram.
 */

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, BookOpen, CheckCircle2, History, Loader2, Megaphone, RefreshCw, Send, Sparkles, Webhook, XCircle } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { cronRunView } from "@/lib/telegram/cron-runs";
import type { CronRunInfo, LinkRole, TelegramAdminStatus } from "@/lib/telegram/types";

type Tone = "ok" | "warn" | "bad";

const TONE: Record<Tone, { cls: string; Icon: typeof CheckCircle2 }> = {
  ok: { cls: "text-averna-neon", Icon: CheckCircle2 },
  warn: { cls: "text-yellow-400", Icon: AlertTriangle },
  bad: { cls: "text-red-400", Icon: XCircle },
};

const ROLE_LABEL: Record<LinkRole, string> = {
  student: "Oʻquvchilar",
  teacher: "Oʻqituvchilar",
  admin: "Administratorlar",
  parent: "Ota-onalar",
};

const BTN = "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const JOB_LABEL: Record<string, string> = {
  "telegram-daily": "Telegram: kechki xabarlar",
  "speaking-recordings-cleanup": "Speaking yozuvlarini tozalash",
};

const LINE_CLS: Record<Tone, string> = { ok: "text-gray-400", warn: "text-yellow-300/80", bad: "text-red-300/80" };

/** Label, tone and counts from lib/telegram/cron-runs: a run that sent nothing, or was cut off, isn't a ✓. */
function CronRunRow({ run }: { run: CronRunInfo }) {
  const v = cronRunView(run);
  const { cls, Icon } = TONE[v.tone];
  return (
    <tr className="border-t border-white/10 align-top">
      <td className="py-2 pr-3 text-white">{JOB_LABEL[run.job] ?? run.job}</td>
      <td className="py-2 pr-3 text-gray-300">{run.day}</td>
      <td className={`py-2 pr-3 ${cls}`}>
        <span className="inline-flex items-center gap-1">
          <Icon className="h-3.5 w-3.5 shrink-0" /> {v.label}
        </span>
        {v.lines.map((line, i) => (
          <span key={i} className={`mt-0.5 block break-words text-xs ${LINE_CLS[v.tone]}`}>
            {line}
          </span>
        ))}
      </td>
      <td className="py-2 text-gray-400">{when(run.at)}</td>
    </tr>
  );
}

function when(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function Row({ label, tone, detail, hint }: { label: string; tone: Tone; detail: React.ReactNode; hint?: React.ReactNode }) {
  const { cls, Icon } = TONE[tone];
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-white">{label}</span>
        <span className={`flex min-w-0 items-center gap-1.5 text-sm ${cls}`}>
          <Icon className="h-4 w-4 shrink-0" />
          <span className="min-w-0 break-all">{detail}</span>
        </span>
      </div>
      {hint && <p className="mt-1.5 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

const Code = ({ children }: { children: React.ReactNode }) => (
  <code className="rounded bg-white/10 px-1.5 py-0.5 text-[0.8em] text-averna-cyan">{children}</code>
);

type BroadcastAudience = "all" | "student" | "teacher" | "parent";

const AUDIENCE_OPTIONS: { id: BroadcastAudience; label: string }[] = [
  { id: "all", label: "Hammaga" },
  { id: "student", label: "Oʻquvchilarga" },
  { id: "teacher", label: "Oʻqituvchilarga" },
  { id: "parent", label: "Ota-onalarga" },
];

export function TelegramPanel({ initial }: { initial: TelegramAdminStatus | null }) {
  const [status, setStatus] = useState<TelegramAdminStatus | null>(initial);
  const [busy, setBusy] = useState<"refresh" | "set_webhook" | "test_message" | "sync_profile" | "broadcast" | null>(null);
  const [audience, setAudience] = useState<BroadcastAudience>("student");
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMsg, setBroadcastMsg] = useState("");
  const [showGuide, setShowGuide] = useState(false);

  const refresh = async () => {
    setBusy("refresh");
    try {
      const res = await fetch("/api/admin/telegram", { cache: "no-store" });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) throw new Error((body as { error?: string } | null)?.error || `Server xatosi (${res.status}).`);
      setStatus(body as TelegramAdminStatus);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Holatni yuklab boʻlmadi.");
    } finally {
      setBusy(null);
    }
  };

  const run = async (action: "set_webhook" | "test_message" | "sync_profile") => {
    setBusy(action);
    try {
      const res = await fetch("/api/admin/telegram", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string; status?: TelegramAdminStatus | null } | null;
      if (body?.status) setStatus(body.status);
      if (!res.ok || !body?.ok) throw new Error(body?.error || `Server xatosi (${res.status}).`);
      toast.success(body.message || "Bajarildi.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Amalni bajarib boʻlmadi.");
    } finally {
      setBusy(null);
    }
  };

  const sendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (broadcastMsg.trim().length < 3) {
      toast.error("Xabar matni kamida 3 ta belgi boʻlishi kerak.");
      return;
    }
    setBusy("broadcast");
    try {
      const res = await fetch("/api/admin/telegram", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "broadcast",
          audience,
          title: broadcastTitle.trim() || undefined,
          message: broadcastMsg.trim(),
        }),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string; status?: TelegramAdminStatus | null } | null;
      if (body?.status) setStatus(body.status);
      if (!res.ok || !body?.ok) throw new Error(body?.error || `Server xatosi (${res.status}).`);
      toast.success(body.message || "Eʼlon yuborildi.");
      setBroadcastTitle("");
      setBroadcastMsg("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Eʼlon yuborilmadi.");
    } finally {
      setBusy(null);
    }
  };

  if (!status) {
    return (
      <div className="glass rounded-2xl border border-white/10 p-6 text-center">
        <p className="text-sm text-gray-300">Holatni yuklab boʻlmadi.</p>
        <button type="button" onClick={() => void refresh()} className={`${BTN} mt-3 border border-white/15 text-gray-200 hover:bg-white/5`}>
          {busy === "refresh" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Qayta urinish
        </button>
      </div>
    );
  }

  const { config, bot, webhook, counts, me } = status;
  const cronRuns = status.cronRuns ?? [];
  const hook = webhook && webhook.ok ? webhook : null;
  const hookHere = !!hook?.url && hook.url === status.expectedWebhookUrl;
  const canSetWebhook = config.ready && !!status.expectedWebhookUrl && !status.preview;
  const totalActive = (Object.keys(counts) as LinkRole[]).reduce((n, r) => n + counts[r].active, 0);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Status */}
      <section className="glass rounded-2xl border border-white/10 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Holat</h2>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={!!busy}
            className={`${BTN} border border-white/15 px-3 py-1.5 text-gray-200 hover:bg-white/5`}
          >
            {busy === "refresh" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Yangilash
          </button>
        </div>
        <div className="space-y-2">
          <Row label="Bot tokeni (TELEGRAM_BOT_TOKEN)" tone={config.token ? "ok" : "bad"} detail={config.token ? "oʻrnatilgan" : "yoʻq"} />
          <Row
            label="Bot username (TELEGRAM_BOT_USERNAME)"
            tone={!config.username ? "bad" : status.usernameMatches === false ? "warn" : "ok"}
            detail={config.username ? `@${config.username}` : "yoʻq yoki notoʻgʻri"}
            hint={
              status.usernameMatches === false && bot && bot.ok
                ? `Botning haqiqiy usernameʼi: @${bot.username}. Havolalar notoʻgʻri botga olib boradi — oʻzgaruvchini tuzating.`
                : undefined
            }
          />
          <Row
            label="Webhook kaliti (TELEGRAM_WEBHOOK_SECRET)"
            tone={config.secretValid ? "ok" : "bad"}
            detail={!config.secret ? "yoʻq" : config.secretValid ? "oʻrnatilgan" : "notoʻgʻri format"}
            hint={
              config.secret && !config.secretValid ? "16–256 ta belgi, faqat A–Z, a–z, 0–9, _ va - (masalan: openssl rand -hex 32)." : undefined
            }
          />
          <Row
            label="Kunlik xabarlar (CRON_SECRET)"
            tone={config.cronSecret ? "ok" : "warn"}
            detail={config.cronSecret ? "oʻrnatilgan" : "yoʻq"}
            hint={
              config.cronSecret
                ? "Har kuni kechqurun (taxminan 19:00 da, Toshkent vaqti) yuboriladi."
                : "Usiz kechki kunlik xabarlar yuborilmaydi."
            }
          />
          <Row
            label="Bot"
            tone={!bot ? "warn" : bot.ok ? "ok" : "bad"}
            detail={!bot ? "—" : bot.ok ? `@${bot.username} · ${bot.firstName}` : bot.error}
          />
          <Row
            label="Webhook"
            tone={!webhook ? "warn" : !webhook.ok ? "bad" : hookHere ? "ok" : hook?.url ? "warn" : "bad"}
            detail={
              !webhook
                ? "—"
                : !webhook.ok
                  ? webhook.error
                  : !webhook.url
                    ? "oʻrnatilmagan"
                    : hookHere
                      ? "toʻgʻri manzilga ulangan"
                      : webhook.url
            }
            hint={
              hook ? (
                <>
                  {hook.url && !hookHere ? "Webhook boshqa manzilga ulangan (masalan, ikkinchi Vercel loyihasi) — bu ham ishlaydi, agar oʻsha loyihada ham aynan shu kalitlar boʻlsa. " : null}
                  {hook.pendingUpdateCount > 0 ? `Navbatda: ${hook.pendingUpdateCount} ta yangilanish. ` : null}
                  {hook.lastErrorMessage ? `Oxirgi xato (${when(hook.lastErrorDate)}): ${hook.lastErrorMessage}` : null}
                  {hook.lastErrorMessage && /\b30[1-8]\b|redirect|moved/i.test(hook.lastErrorMessage)
                    ? " — domen boshqa manzilga yoʻnaltiryapti, Telegram esa redirectga ergashmaydi: NEXTAUTH_URL ga toʻgʻridan-toʻgʻri javob beradigan manzilni yozing va webhookni qayta oʻrnating."
                    : null}
                </>
              ) : undefined
            }
          />
          <Row
            label="Ilova havolasi (xabarlardagi tugma)"
            tone={config.appUrl ? "ok" : "warn"}
            detail={config.appUrl ?? "yoʻq"}
            hint={config.appUrl ? undefined : "NEXTAUTH_URL (https) yoki Vercel production domeni kerak — usiz xabarlar tugmasiz boradi."}
          />
        </div>
        <p className={`mt-4 text-sm ${config.ready ? "text-averna-neon" : "text-yellow-300"}`}>
          {config.ready
            ? "Telegram yoqilgan: ulash, bildirishnomalar va kunlik xabarlar ishlaydi."
            : "Telegram hali oʻchiq: yuqoridagi uchta TELEGRAM_* oʻzgaruvchisi kerak. Usiz bildirishnomalar faqat ilova ichida qoladi."}
        </p>
      </section>

      {/* Linked chats */}
      <section className="glass rounded-2xl border border-white/10 p-5">
        <h2 className="mb-4 text-lg font-bold text-white">
          Ulangan chatlar <span className="text-sm font-normal text-gray-400">· faol: {totalActive}</span>
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {(Object.keys(ROLE_LABEL) as LinkRole[]).map((r) => (
            <div key={r} className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
              <p className="text-xs text-gray-400">{ROLE_LABEL[r]}</p>
              <p className="text-2xl font-bold text-white">{counts[r].active}</p>
              {counts[r].inactive > 0 && <p className="text-xs text-gray-500">toʻxtatilgan: {counts[r].inactive}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* Daily jobs (cron_runs) */}
      <section className="glass rounded-2xl border border-white/10 p-5">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
          <History className="h-5 w-5 text-averna-cyan" /> Kunlik ishlar{" "}
          <span className="text-sm font-normal text-gray-400">· oxirgi ishga tushirishlar</span>
        </h2>
        {cronRuns.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-gray-400">
                  <th className="pb-2 pr-3 font-medium">Ish</th>
                  <th className="pb-2 pr-3 font-medium">Kun</th>
                  <th className="pb-2 pr-3 font-medium">Holat</th>
                  <th className="pb-2 font-medium">Vaqt</th>
                </tr>
              </thead>
              <tbody>
                {cronRuns.map((run) => (
                  <CronRunRow key={`${run.job}:${run.day}`} run={run} />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-400">Hali birorta ishga tushirish yoʻq — cron har kuni kechqurun (taxminan 19:00 da) ishlaydi.</p>
        )}
        <p className="mt-3 text-xs text-gray-500">
          Ikkala Vercel loyihasining cronʼi ham ishlaydi: kunni shu ishni bajara oladigan loyiha oladi. Xato bilan tugagan yoki uzilib
          qolgan ishni oʻsha kuni keyingi ishga tushirish qayta bajaradi. Raqamlar ish oxirida yozib qoʻyilgan natija: nechta xabar
          yuborildi, nechtasi xato berdi yoki vaqt/limit tufayli yuborilmay qoldi.
        </p>
      </section>

      {/* Actions */}
      <section className="glass rounded-2xl border border-white/10 p-5">
        <h2 className="mb-4 text-lg font-bold text-white">Amallar</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void run("set_webhook")}
            disabled={!!busy || !canSetWebhook}
            className={`${BTN} bg-averna-primary text-white hover:bg-averna-light`}
          >
            {busy === "set_webhook" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Webhook className="h-4 w-4" />} Webhookni oʻrnatish
          </button>
          <button
            type="button"
            onClick={() => void run("sync_profile")}
            disabled={!!busy || !config.token}
            className={`${BTN} border border-averna-cyan/35 bg-averna-cyan/10 text-averna-cyan hover:bg-averna-cyan/20`}
          >
            {busy === "sync_profile" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Menyu va profilni yangilash
          </button>
          <button
            type="button"
            onClick={() => void run("test_message")}
            disabled={!!busy || !config.token || !me.linked}
            className={`${BTN} border border-white/15 text-gray-200 hover:bg-white/5`}
          >
            {busy === "test_message" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Test xabar yuborish
          </button>
        </div>
        <div className="mt-3 space-y-1 text-xs text-gray-400">
          {status.preview && (
            <p className="text-yellow-300">
              Bu preview deployment — webhookni faqat production saytidan oʻrnatish mumkin (aks holda bot hamma uchun ishlamay qoladi).
            </p>
          )}
          <p>
            Webhook manzili:{" "}
            {status.expectedWebhookUrl ? (
              <Code>{status.expectedWebhookUrl}</Code>
            ) : (
              <span className="text-yellow-300">faqat HTTPS domen orqali ochilganda oʻrnatiladi.</span>
            )}
          </p>
          <p>
            Test xabar sizning Telegramʼingizga boradi
            {me.linked ? (
              me.username ? ` (@${me.username})` : ""
            ) : (
              <>
                {" "}
                — avval{" "}
                <Link href="/settings#telegram" className="text-averna-cyan hover:underline">
                  Settings → Telegram
                </Link>{" "}
                orqali ulaning
              </>
            )}
            .
          </p>
        </div>
      </section>

      {/* Quick Broadcast */}
      <section className="glass rounded-2xl border border-white/10 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Megaphone className="h-5 w-5 text-averna-cyan" /> Tezkor Telegram xabar yuborish
          </h2>
          <span className="text-xs text-gray-400">
            Faol qabul qiluvchilar:{" "}
            <strong className="text-white">
              {audience === "all" ? totalActive : counts[audience].active}
            </strong>
          </span>
        </div>
        <form onSubmit={(e) => void sendBroadcast(e)} className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {AUDIENCE_OPTIONS.map((opt) => {
              const count = opt.id === "all" ? totalActive : counts[opt.id].active;
              const active = audience === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAudience(opt.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-averna-primary text-white"
                      : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
                  }`}
                >
                  {opt.label} ({count})
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={broadcastTitle}
            onChange={(e) => setBroadcastTitle(e.target.value)}
            maxLength={120}
            placeholder="Sarlavha (ixtiyoriy, masalan: 📢 Muhim eʼlon)"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2 text-sm text-white placeholder:text-gray-500 focus:border-averna-cyan/50 focus:outline-none"
          />
          <textarea
            rows={3}
            value={broadcastMsg}
            onChange={(e) => setBroadcastMsg(e.target.value)}
            maxLength={1000}
            placeholder="Xabar matnini yozing… (oʻquvchilar, oʻqituvchilar yoki ota-onalarning Telegramʼiga darhol boradi)"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder:text-gray-500 focus:border-averna-cyan/50 focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-gray-500">{broadcastMsg.length}/1000 belgi</span>
            <button
              type="submit"
              disabled={!!busy || !config.token || broadcastMsg.trim().length < 3 || (audience === "all" ? totalActive : counts[audience].active) === 0}
              className={`${BTN} bg-averna-primary text-white hover:bg-averna-light`}
            >
              {busy === "broadcast" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Xabarni yuborish
            </button>
          </div>
        </form>
      </section>

      {/* BotFather Setup / Swap Guide */}
      <section className="glass rounded-2xl border border-white/10 p-5">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span className="flex items-center gap-2 text-base font-bold text-white">
            <BookOpen className="h-5 w-5 text-averna-cyan" /> Yangi Telegram bot yaratish yoki almashtirish (@BotFather)
          </span>
          <span className="text-xs font-medium text-averna-cyan">{showGuide ? "Yopish" : "Qoʻllanmani ochish"}</span>
        </button>
        {showGuide && (
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-gray-300">
            <li>
              Telegramʼda <Code>@BotFather</Code> ga kiring, <Code>/newbot</Code> yuboring, nom (masalan <Code>Averna IELTS</Code>) va username (masalan <Code>AvernaIELTSBot</Code>) tanlang.
            </li>
            <li>
              Vercel loyihangizda <strong>Settings → Environment Variables</strong> boʻlimiga 3 ta qiymatni yozing:
              <div className="mt-1.5 space-y-1 text-xs text-gray-400">
                <div>• <Code>TELEGRAM_BOT_TOKEN</Code> — BotFather bergan token</div>
                <div>• <Code>TELEGRAM_BOT_USERNAME</Code> — bot usernameʼi <Code>@</Code> belgisisiz</div>
                <div>• <Code>TELEGRAM_WEBHOOK_SECRET</Code> — 32+ belgili tasodifiy sirli kalit (A–Z, a–z, 0–9, _, -)</div>
              </div>
            </li>
            <li>
              Vercelʼda <strong>Redeploy</strong> qiling (yangi oʻzgaruvchilar kuchga kirishi uchun).
            </li>
            <li>
              Shu sahifaga qaytib <strong>Webhookni oʻrnatish</strong> tugmasini bosing — bot menyusi (<Code>/menu</Code>, <Code>/status</Code>, <Code>/homework</Code>, <Code>/quiz</Code>, <Code>/reviews</Code>, <Code>/leads</Code>) va profil tavsifi avtomatik sozlanadi!
            </li>
          </ol>
        )}
      </section>
    </div>
  );
}
