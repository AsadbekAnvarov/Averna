export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, AudioLines, Bot, ClipboardList, Mic, Radio, Sparkles, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { isSpeakingTime } from "@/lib/utils";
import { levelLabel } from "@/lib/speaking/level";
import { PAUSED_MESSAGE, isPeerSpeakingPaused, peerPresence, studentPeerLevel } from "@/lib/speaking/peer-store";
import { peerProgress, type PeerProgress } from "@/lib/speaking/peer-progress";
import { PeerSpeakingHub, type PeerHubProps } from "@/components/speaking/peer-hub";
import { PeerProgressCard } from "@/components/speaking/peer-progress-card";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";

export const metadata = { title: "Speaking" };

/** Always-available 24/7 speaking options shown first so the page never feels empty. */
const INSTANT_PRACTICE = [
  {
    href: "/learning/examiner",
    icon: Bot,
    title: "AI Examiner",
    badge: "Instant Band",
    tone: "bg-averna-neon/15 text-averna-neon",
    text: "Answer real IELTS Part 1–3 questions out loud and get an immediate band estimate.",
  },
  {
    href: "/coach/live",
    icon: Radio,
    title: "Live AI Partner",
    badge: "24/7 Voice",
    tone: "bg-averna-cyan/15 text-averna-cyan",
    text: "Have a natural voice conversation with an AI speaking partner, then review phrases.",
  },
  {
    href: "/learning/speaking/solo",
    icon: Mic,
    title: "Practise alone",
    badge: "Part 1–3",
    tone: "bg-amber-400/15 text-amber-400",
    text: "Cue cards with a real 1-minute prep and 2-minute speaking timer — at your own pace.",
  },
  {
    href: "/learning/speaking-test",
    icon: ClipboardList,
    title: "Full Speaking test",
    badge: "11–14 min",
    tone: "bg-averna-neon/15 text-averna-neon",
    text: "Complete three-part exam interview with full review.",
  },
  {
    href: "/studio/voice-journal",
    icon: Sparkles,
    title: "Voice Journal",
    badge: "60 sec",
    tone: "bg-averna-cyan/15 text-averna-cyan",
    text: "Record a quick daily spoken diary to track your fluency over time.",
  },
  {
    href: "/learning/pronunciation",
    icon: AudioLines,
    title: "Pronunciation",
    badge: "Clarity",
    tone: "bg-amber-400/15 text-amber-400",
    text: "Read target sentences out loud and get instant pronunciation scoring.",
  },
];

/**
 * The Speaking hub (/learning/speaking):
 * 1. Instant 24/7 practice (AI Examiner, Live AI Partner, Solo Cue Cards, Full Test, Voice Journal, Pronunciation).
 * 2. Daily Speaking Lobby (19:00–21:00 Fergana) for 1-on-1 classmate practice — never greets students with a cold "0 online" dead end.
 */
export default async function SpeakingPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  const role = session.user.role;

  const hub: PeerHubProps = {
    mode: role === "STUDENT" ? "student" : role === "TEACHER" || role === "ADMIN" ? "staff" : "viewer",
    levelLabel: null,
    paused: false,
    pausedMessage: PAUSED_MESSAGE,
    initialLooking: 0,
    speakingTimeLive: isSpeakingTime(),
  };

  const now = Date.now();
  let progress: PeerProgress | null = null;
  if (role === "STUDENT") {
    const student = await db.student
      .findUnique({ where: { userId: session.user.id }, select: { id: true, level: true, targetBand: true } })
      .catch(() => null);
    if (student) {
      const [level, paused, presence, mine] = await Promise.all([
        studentPeerLevel(student),
        isPeerSpeakingPaused(student.id).catch(() => false),
        peerPresence(now, student.id).catch(() => null),
        peerProgress(student.id, new Date(now)).catch(() => null),
      ]);
      hub.levelLabel = levelLabel(level);
      hub.paused = paused;
      hub.initialLooking = presence?.total ?? 0;
      progress = mine;
    } else {
      hub.mode = "viewer";
    }
  } else {
    hub.initialLooking = (await peerPresence(now).catch(() => null))?.total ?? 0;
  }

  return (
    <div className="min-h-screen premium-gradient">
      <main className="container mx-auto max-w-5xl px-4 py-4 pb-10 sm:py-6 lg:pb-8 space-y-8">
        <PageHeader
          back={{ href: "/learning", label: "Back to Learning" }}
          icon={Mic}
          iconClassName="text-averna-neon"
          title="IELTS Speaking"
          subtitle="Start practising right away with AI or solo cue cards, or join classmates in the daily 19:00–21:00 Speaking Lobby."
        />

        {/* Always-available practice first */}
        <section aria-labelledby="speaking-instant-title">
          <SectionHeader
            icon={Sparkles}
            title="Practise right now"
            subtitle="Available 24/7 — no waiting required"
            accent="text-averna-neon"
          />
          <ul id="speaking-instant-title" role="list" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {INSTANT_PRACTICE.map((m) => (
              <li key={m.href}>
                <Link
                  href={m.href}
                  className="av-panel group flex h-full min-h-[120px] flex-col gap-2.5 rounded-2xl border border-white/10 p-4 transition-colors hover:border-averna-neon/40"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${m.tone}`} aria-hidden>
                      <m.icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-semibold text-white">{m.title}</span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-gray-300">
                      {m.badge}
                    </span>
                  </div>
                  <span className="text-xs leading-relaxed text-gray-400">{m.text}</span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-semibold text-averna-neon">
                    Open
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Daily Speaking Lobby (19:00–21:00 Fergana) */}
        <section aria-label="Daily Speaking Lobby" className="space-y-4">
          <SectionHeader
            icon={Users}
            title="Daily Speaking Lobby"
            subtitle="Live 1-on-1 classmate practice every evening · 19:00–21:00 Fergana"
            accent="text-amber-400"
          />
          <PeerSpeakingHub {...hub} />
          {progress && <PeerProgressCard progress={progress} />}
        </section>
      </main>
    </div>
  );
}
