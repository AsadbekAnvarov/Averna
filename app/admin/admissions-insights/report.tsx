import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, BarChart3, ListFilter } from "lucide-react";
import { AVERNA_TZ } from "@/lib/utils";
import { sourceLabels } from "@/lib/trial-preferences";
import { reportLimit, reportPeriods, type AdmissionsInsights } from "@/lib/admissions-insights";

const panel = "glass rounded-2xl border border-white/10 p-4 sm:p-6";
const nav = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 text-sm font-medium text-gray-200 hover:border-averna-cyan/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-cyan";
const hint = "mt-2 text-sm leading-relaxed text-gray-400";
const pageSize = 8;
const date = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: AVERNA_TZ });
const labels = { ...sourceLabels, unknown: "Nomaʼlum" };

function url(days: number, waiting: boolean, page = 1) {
  return "/admin/admissions-insights?days=" + days + (waiting ? "&waiting=1" : "") + (page > 1 ? "&page=" + page : "");
}

function metric(label: string, value: number | string) {
  return (
    <div key={label} className="min-w-0">
      <dt className="text-xs leading-5 text-gray-400 md:sr-only">{label}</dt>
      <dd className="font-semibold tabular-nums text-white">{value}</dd>
    </div>
  );
}

/** A row becomes a self-labelled card on narrow screens. */
function headings(first: string, columns: string[]) {
  return (
    <div aria-hidden="true" className="mt-5 hidden grid-cols-[2fr_3fr] items-end gap-3 text-xs text-gray-400 md:grid">
      <span>{first}</span>
      <div className="grid grid-cols-4 gap-2 text-right">{columns.map(c => <span key={c}>{c}</span>)}</div>
    </div>
  );
}

const rowClass = "grid gap-2 border-t border-white/10 py-3 md:grid-cols-[2fr_3fr] md:items-center md:gap-3";
const cells = "grid grid-cols-2 gap-2 text-sm sm:grid-cols-4 md:text-right";

function Demand({ data, page, waitingOnly }: Props) {
  const list = waitingOnly ? data.demand.filter(g => g.waiting > 0) : data.demand;
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const current = Math.min(page, pages);
  const columns = ["Arizalar", "Guruh tanlagan", "Kutish belgisi", "Hali navbatda"];
  return (
    <section id="demand" className={panel} aria-labelledby="demand-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="demand-title" className="flex items-center gap-2 text-lg font-semibold text-white">
          <ListFilter className="h-5 w-5 text-averna-cyan" aria-hidden /> Jadvalga talab
        </h2>
        {data.demand.length > 0 && (
          <Link prefetch={false} href={url(data.period, !waitingOnly) + "#demand"} className={nav}>
            {waitingOnly ? "Barcha jadvallar" : "Faqat navbat bor jadvallar"}
          </Link>
        )}
      </div>
      <p className={hint}>
        Jadval, daraja yoki navbat tanlangan arizalar: {data.totals.preferences}. Bular tasdiqlangan joylar emas. Bitta ariza bir marta sanaladi.
        Koʻrsatilmagan daraja, vaqt yoki kunlar tanlangan guruh jadvalidan olinadi.
      </p>
      {list.length ? (
        <>
          {headings("Daraja · vaqt · kunlar", columns)}
          <ul className="mt-3">
            {list.slice((current - 1) * pageSize, current * pageSize).map(g => (
              <li key={[g.level, g.time, g.days].join("|")} className={rowClass}>
                <div>
                  <p className="font-semibold text-white">
                    <span className="text-averna-cyan">{g.level ?? "Daraja tanlanmagan"}</span> · {g.time ?? "vaqt tanlanmagan"}
                  </p>
                  <p className="text-sm text-gray-300">{g.days ?? "Kunlar tanlanmagan"}</p>
                </div>
                <dl className={cells}>
                  {[g.requests, g.chosen, g.flagged, g.waiting].map((n, i) => metric(columns[i], n))}
                </dl>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label="Jadval sahifalari" className="flex flex-wrap items-center justify-end gap-2">
              <span className="mr-auto text-sm tabular-nums text-gray-300">{current} / {pages}</span>
              {current > 1 && <Link prefetch={false} className={nav} href={url(data.period, waitingOnly, current - 1) + "#demand"}><ArrowLeft className="h-4 w-4" aria-hidden /> Oldingi</Link>}
              {current < pages && <Link prefetch={false} className={nav} href={url(data.period, waitingOnly, current + 1) + "#demand"}>Keyingi <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
            </nav>
          )}
          <p className={hint}>
            «Kutish belgisi» ariza topshirilganda qoʻyilgan. «Hali navbatda» shu arizalardan sinov vaqti tasdiqlanmagan, yangi holatdagilarini koʻrsatadi.
          </p>
        </>
      ) : (
        <p className="mt-4 text-sm text-gray-300">{waitingOnly ? "Navbatda qolgan arizalar yoʻq." : "Bu davrda jadval, daraja yoki kutish roʻyxati tanlanmagan."}</p>
      )}
    </section>
  );
}

function Channels({ data }: { data: AdmissionsInsights }) {
  const columns = ["Arizalar", "Sinovga kelgan", "Keyin qabul qilingan", "Sinovdan qabulga"];
  return (
    <section className={panel} aria-labelledby="channels-title">
      <h2 id="channels-title" className="flex items-center gap-2 text-lg font-semibold text-white">
        <BarChart3 className="h-5 w-5 text-averna-neon" aria-hidden /> Manbalar va qabul
      </h2>
      <p className={hint}>
        Manbani ariza beruvchi ixtiyoriy tanlaydi. Javobsiz va eski arizalar «Nomaʼlum» qatorida.
        Sinovga yozilish emas, administrator tasdiqlagan ishtirok hisoblanadi.
      </p>
      {headings("Manba · arizalardagi ulushi", columns)}
      <ul className="mt-3">
        {data.channels.map(c => (
          <li key={c.source} className={rowClass}>
            <div>
              <p className="font-semibold text-white">{labels[c.source]}</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
                <div className="h-full rounded-full bg-averna-neon" style={{ width: (100 * c.requests / data.totals.requests) + "%" }} />
              </div>
              {c.otherEnrolled > 0 && <p className="mt-1 text-xs text-gray-400">Qabul tarixi toʻliq emas: {c.otherEnrolled}</p>}
            </div>
            <dl className={cells}>
              {[c.requests, c.attended, c.converted, c.attended ? Math.round(100 * c.converted / c.attended) + "%" : "—"]
                .map((n, i) => metric(columns[i], n))}
            </dl>
          </li>
        ))}
      </ul>
      <p className={hint}>
        Foiz sinovga kelganlardan qanchasi keyin qabul qilinganini koʻrsatadi. Ishtirok qayd etilmasa, foiz hisoblanmaydi.
        {data.totals.otherEnrolled > 0 && ` Yana ${data.totals.otherEnrolled} ta qabulda sinov va qabul ketma-ketligi tasdiqlanmagan. Ular natijaga qoʻshilmadi.`}
      </p>
    </section>
  );
}

type Props = { data: AdmissionsInsights; page: number; waitingOnly: boolean };

export function AdmissionsReport({ data, page, waitingOnly }: Props) {
  const totals = data.totals;
  const summary = [
    ["Arizalar", totals.requests], ["Hali navbatda", totals.waiting],
    ["Sinovga kelgan", totals.attended], ["Sinovdan keyin qabul", totals.converted],
  ] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-300">Ariza sanasi: {date.format(data.start)} – {date.format(data.now)} · Toshkent</p>
        <nav aria-label="Ariza davri" className="flex flex-wrap gap-1.5">
          {reportPeriods.map(days => (
            <Link prefetch={false} key={days} href={url(days, waitingOnly)} aria-current={data.period === days ? "page" : undefined}
              className={nav + " aria-[current=page]:border-averna-cyan/60 aria-[current=page]:bg-averna-cyan/10 aria-[current=page]:text-averna-cyan"}>
              {days} kun
            </Link>
          ))}
        </nav>
      </div>
      {data.limited && <p role="status" className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-100">Faqat eng soʻnggi {reportLimit} ta ariza hisoblandi. Toʻliqroq tahlil uchun qisqaroq davrni tanlang.</p>}
      {totals.requests === 0 ? (
        <p className={panel + " text-gray-300"}>Tanlangan davrda arizalar yoʻq. Boshqa davrni tanlang.</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {summary.map(([label, count]) => (
              <div key={label} className="glass flex flex-col justify-between gap-2 rounded-2xl border border-white/10 p-4">
                <dt className="text-sm text-gray-300">{label}</dt>
                <dd className="text-2xl font-bold tabular-nums text-white">{count}</dd>
              </div>
            ))}
          </dl>
          <Demand data={data} page={page} waitingOnly={waitingOnly} />
          <section className={panel} aria-labelledby="confirmed-title">
            <h2 id="confirmed-title" className="flex items-center gap-2 text-lg font-semibold text-white">
              <CalendarDays className="h-5 w-5 shrink-0 text-averna-cyan" aria-hidden /> Tasdiqlangan sinovlar: {totals.upcoming}
            </h2>
            <p className={hint}>Shu davrdagi arizalardan faqat kelgusi sinovlar. Kun va vaqt tasdiqlangan taklifnomadan olinadi.</p>
            {data.upcoming.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {data.upcoming.map(slot => (
                  <li key={slot.day + slot.period} className="rounded-xl border border-white/15 px-3 py-2 text-sm text-gray-200">
                    {slot.day} · {slot.period}: <strong className="text-averna-cyan">{slot.bookings}</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <Channels data={data} />
        </>
      )}
    </div>
  );
}
