import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, CalendarDays, ChevronLeft, ClipboardCheck, ListChecks } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdmissionsLeads } from "@/components/admin/admissions-leads";
import { leadId, listAdminLeads } from "@/lib/admin-leads";
import { pendingReviews } from "@/lib/admin-attendance-review";
import { localTime, openTasks, operationsAdmin, staffingGaps, taskScopes, type TaskScope } from "@/lib/admin-operations";
import { reviewAttendance } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bugungi ishlar · Averna", robots: { index: false, follow: false } };

type Search = { lead?: string; page?: string; reviews?: string; review?: string; scope?: string };
const pageNumber = (value?: string) => typeof value === "string" && /^[1-9]\d{0,3}$/.test(value) ? Number(value) : 1;
const panel = "glass min-w-0 scroll-mt-24 rounded-2xl border border-line p-4 sm:p-5";
const heading = "flex items-center gap-2 text-lg font-bold text-ink";
const link = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong px-3 py-2 text-sm font-semibold text-brand-ink transition hover:bg-brand/10";
const muted = "text-sm leading-relaxed text-ink-muted";

const scopes: Record<TaskScope, string> = { all: "Barchasi", mine: "Mening vazifalarim", unassigned: "Masʼulsiz", overdue: "Muddati oʻtgan" };
const scopeOf = (value: unknown) => taskScopes.find(scope => scope === value) ?? "all";
const listUrl = (page: number, scope: TaskScope, reviewPage: number) =>
  "/admin/operations?" + new URLSearchParams({ page: String(page), scope, reviews: String(reviewPage) });
const mutedPage = (page: number) => page + "-sahifa";

function Pager({ page, more, url, label }: { page: number; more: boolean; url: (p: number) => string; label: string }) {
  if (!more && page === 1) return null;
  return <nav aria-label={label} className="mt-4 flex flex-wrap items-center gap-2">
    {page > 1 && <Link prefetch={false} className={link} href={url(page - 1)}>Oldingi</Link>}
    <span className={muted}>{mutedPage(page)}</span>
    {more && <Link prefetch={false} className={link} href={url(page + 1)}>Keyingi</Link>}
  </nav>;
}

const unavailable = <p className="mt-3 text-sm text-amber-300" role="alert">Maʼlumotni yuklab boʻlmadi. Sahifani yangilang.</p>;

async function Today({ query, adminId }: { query: Search; adminId: string }) {
  const scope = scopeOf(query.scope);
  const page = pageNumber(query.page);
  const reviewPage = pageNumber(query.reviews);
  const now = new Date();
  const [intake, attendance, gaps] = await Promise.allSettled([
    openTasks(now, page, scope, adminId), pendingReviews(now, reviewPage), staffingGaps(),
  ]);
  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <Link className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-brand-ink" href="/admin/dashboard">
          <ChevronLeft className="h-4 w-4" aria-hidden /> Boshqaruv paneli
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-ink">Bugungi ishlar</h1>
        <p className={muted}>{localTime(now.getTime())} · Toshkent. Hech kimga avtomatik xabar yuborilmaydi.</p>
      </div>
      <Link prefetch={false} className={link} href="/admin/dashboard?tab=people#leads">Barcha arizalar <ArrowRight size={16} aria-hidden /></Link>
    </div>
    <nav className="mb-4 flex flex-wrap gap-2" aria-label="Ishlar boʻlimlari">
      <a href="#intake" className={link}>Qabul</a>
      <a href="#attendance" className={link}>Davomat</a>
      <a href="#groups" className={link}>Jadval</a>
    </nav>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section className={panel} id="intake">
        <h2 className={heading}><ListChecks className="h-5 w-5 text-brand-ink" aria-hidden />Qabul va sinov darslari</h2>
        <p className={muted}>Muddati oʻtgan ishlar avval koʻrsatiladi.</p>
        <nav aria-label="Qabul vazifalarini saralash" className="mt-3 flex flex-wrap gap-2">
          {taskScopes.map(value => <Link key={value} prefetch={false} href={listUrl(1, value, reviewPage) + "#intake"}
            aria-current={scope === value ? "page" : undefined} className={link + (scope === value ? " bg-brand/15" : "")}>{scopes[value]}</Link>)}
        </nav>
        {intake.status === "rejected" ? unavailable : <>
          {!intake.value.tasks.length && <p className="mt-4 text-sm">Bu filtrda bugungi qabul vazifalari yoʻq.</p>}
          <p className="mt-2 text-sm text-ink-muted">{intake.value.total} ta vazifa</p>
          <ul className="mt-2 divide-y divide-line">
            {intake.value.tasks.map(t => <li key={t.id}>
              <Link prefetch={false} href={listUrl(intake.value.page, scope, reviewPage) + "&lead=" + encodeURIComponent(t.id)}
                className="group flex min-w-0 items-center justify-between gap-3 rounded-lg py-4 focus-visible:outline-brand">
                <div className="min-w-0 space-y-1 break-words">
                  <p className="text-xs font-semibold text-brand-ink">{t.action}</p>
                  <p className="font-semibold text-ink group-hover:underline">{t.name}</p>
                  <p className={muted}>{t.group ? t.group + " · " : ""}Masʼul: {t.owner}</p>
                  {t.lesson && <p className="text-sm text-ink">Sinov: {t.lesson} · {t.teacher}</p>}
                  {t.followUp && <p className={t.followUpLate ? "text-sm text-amber-300" : muted}>{t.followUpLate ? "Muddati oʻtgan" : "Aloqa"}: {t.followUp}</p>}
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-brand-ink transition group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>)}
          </ul>
          <Pager label="Qabul vazifalari sahifalari" page={intake.value.page} more={intake.value.page < intake.value.pages} url={p => listUrl(p, scope, reviewPage) + "#intake"} />
        </>}
      </section>
      <div className="min-w-0 space-y-5">
        <section className={panel} id="attendance">
          <h2 className={heading}><ClipboardCheck className="h-5 w-5 text-brand-ink" aria-hidden />Davomatni tekshirish</h2>
          <p className={muted}>Oxirgi 90 kun: uch darsga ketma-ket kelib, keyin kamida ikki darsni qoldirganlar. Sababli yoki belgilanmagan kun hisoblanmaydi.</p>
          {query.review === "done" && <p className="mt-2 text-sm text-brand-ink" role="status">Tekshiruv qayd etildi. Davomat oʻzgarmadi.</p>}
          {query.review === "stale" && <p className="mt-2 text-sm text-amber-300" role="status">Yozuv oʻzgargan yoki tekshirilgan.</p>}
          {query.review === "retry" && <p className="mt-2 text-sm text-amber-300" role="status">Keyinroq qayta urinib koʻring.</p>}
          {attendance.status === "rejected" ? unavailable : <>
            {!attendance.value.reviews.length && <p className="mt-4 text-sm">Bu roʻyxatda tekshiruv qolmadi.</p>}
            <ul className="mt-2 divide-y divide-line">
              {attendance.value.reviews.map(row => <li key={row.key} className="space-y-2 break-words py-4">
                <p className="font-semibold text-ink">{row.student} · {row.group}</p>
                <p className={muted}>Qatnashgan: {[...row.previous].reverse().join(", ")}</p>
                <p className="text-sm text-ink">Kelmagan: {row.first} – {row.latest} · {row.count} dars</p>
                <form action={reviewAttendance}>
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="key" value={row.key} />
                  <input type="hidden" name="page" value={reviewPage} />
                  <button type="submit" className={link}>Tekshirdim</button>
                </form>
              </li>)}
            </ul>
            <Pager label="Davomat sahifalari" page={reviewPage} more={attendance.value.limited} url={p => listUrl(page, scope, p) + "#attendance"} />
          </>}
        </section>
        <section className={panel} id="groups">
          <h2 className={heading}><CalendarDays className="h-5 w-5 text-brand-ink" aria-hidden />Guruhlar jadvali</h2>
          <p className={muted}>Faqat oʻquvchisi bor guruhlar.</p>
          {gaps.status === "rejected" ? unavailable : <>
            {!gaps.value.length && <p className="mt-4 text-sm">Jadval yoki oʻqituvchi roli boʻyicha kamchilik topilmadi.</p>}
            <ul className="mt-2 divide-y divide-line">
              {gaps.value.map(g => <li key={g.id}>
                <Link prefetch={false} className="flex items-center justify-between gap-3 py-4 hover:underline" href={"/admin/groups#group-" + encodeURIComponent(g.id)}>
                  <div className="min-w-0 break-words"><p className="font-semibold">{g.name}</p><p className={muted}>{g.reasons.join(" · ")}</p></div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-brand-ink" aria-hidden />
                </Link>
              </li>)}
            </ul>
          </>}
        </section>
      </div>
    </div>
  </>;
}

export default async function OperationsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await operationsAdmin();
  if (!user) redirect("/auth/signin");
  const query = await searchParams;
  if (query.lead !== undefined && !leadId.safeParse(query.lead).success) notFound();
  const selection = query.lead ? await listAdminLeads(query.lead) : null;
  if (selection && !selection.leads.length) notFound();
  return <div className="min-h-screen premium-gradient">
    <main className={"container mx-auto px-4 py-4 text-ink sm:py-6 " + (selection ? "max-w-2xl" : "max-w-6xl")}>
      <AdminHeader user={user} title="Bugungi ishlar" />
      {selection ? <>
        <h1 className="sr-only">Arizani tekshirish</h1>
        <Link prefetch={false} className={link + " mb-4"} href={listUrl(pageNumber(query.page), scopeOf(query.scope), pageNumber(query.reviews)) + "#intake"}>
          <ChevronLeft size={16} aria-hidden />Bugungi ishlarga qaytish
        </Link>
        <AdmissionsLeads key={selection.focus} initial={selection} />
      </> : <Today query={query} adminId={user.id} />}
    </main>
  </div>;
}
