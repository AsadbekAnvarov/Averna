export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, AudioLines, Bot, ClipboardList, Mic, NotebookPen, Radio } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { isSpeakingTime } from "@/lib/utils";
import { levelLabel } from "@/lib/speaking/level";
import { PAUSED_MESSAGE, isPeerSpeakingPaused, peerPresence, studentPeerLevel } from "@/lib/speaking/peer-store";
import { peerProgress, type PeerProgress } from "@/lib/speaking/peer-progress";
import { PeerSpeakingHub, type PeerHubProps } from "@/components/speaking/peer-hub";
import { PeerProgressCard } from "@/components/speaking/peer-progress-card";

export const metadata = { title: "Speaking" };

/** Always available — the first thing on the page, so it never looks empty. */
const ANYTIME = [
  {
    href: "/learning/examiner",
    icon: Bot,
    title: "AI Speaking Examiner",
    text: "Answer out loud and get an instant band estimate.",
    tone: "bg-averna-cyan/15 text-averna-cyan",
  },
  {
    href: "/studio/voice-journal",
    icon: NotebookPen,
    title: "Voice Journal",
    text: "A 60-second spoken diary that tracks your fluency.",
    tone: "bg-averna-pink/15 text-averna-pink",
  },
  {
    href: "/learning/speaking/solo",
    icon: Mic,
    title: "Solo practice & cue cards",
    text: "Part 1, 2 and 3 questions with a Part 2 timer — at your own pace.",
    tone: "bg-averna-neon/15 text-averna-neon",
  },
];

const MORE = [
  {
    href: "/coach/live",
    icon: Radio,
    title: "Live Speaking Partner",
    text: "A short live voice chat with an AI partner.",
  },
  {
    href: "/learning/speaking-test",
    icon: ClipboardList,
    title: "Full Speaking test",
    text: "The complete three-part interview.",
  },
  {
    href: "/learning/pronunciation",
    icon: AudioLines,
    title: "Pronunciation",
    text: "Say a sentence out loud and get it scored.",
  },
];

/**
 * The Speaking hub: what you can do right now first (AI Speaking Examiner,
 * Voice Journal, solo practice), then the Daily Speaking Lobby for peer 1-on-1
 * speaking (busiest 19:00–21:00 Fergana, open any time — docs/peer-speaking.md
 * §1), then the other ways to practise.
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
      <div className="container mx-auto max-w-3xl px-4 py-4 pb-10 sm:py-6 lg:pb-6">
        <Link href="/learning" className="mb-3 inline-flex min-h-[44px] items-center text-sm text-averna-neon hover:underline">
          ← Back to Learning
        </Link>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Speaking</h1>
        <p className="mt-1 text-sm text-gray-300">Practise any time, then meet a classmate in the evening lobby.</p>

        <section aria-labelledby="speaking-anytime-title" className="mt-4">
          <h2 id="speaking-anytime-title" className="mb-3 text-lg font-semibold text-white">
            Practise now
          </h2>
          <ul role="list" className="grid gap-3 sm:grid-cols-3">
            {ANYTIME.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="av-panel glow-hover group flex h-full min-h-[44px] items-start gap-3 rounded-2xl p-4 sm:flex-col">
                  <span aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${m.tone}`}>
                    <m.icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-white">
                      {m.title}
                      <ArrowRight
                        className="ml-auto h-4 w-4 shrink-0 text-gray-500 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                        aria-hidden
                      />
                    </span>
                    <span className="mt-0.5 block text-xs text-gray-400">{m.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-6">
          <PeerSpeakingHub {...hub} />
        </div>
        {progress && <PeerProgressCard progress={progress} />}

        <section aria-labelledby="speaking-more-title" className="mt-6">
          <h2 id="speaking-more-title" className="mb-3 text-lg font-semibold text-white">
            More ways to practise
          </h2>
          <ul role="list" className="grid gap-3 sm:grid-cols-3">
            {MORE.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="av-panel glow-hover group flex h-full min-h-[44px] flex-col gap-2 rounded-2xl p-4">
                  <span className="flex items-center gap-2 text-sm font-semibold text-white">
                    <m.icon className="h-4 w-4 text-averna-cyan" aria-hidden />
                    {m.title}
                    <ArrowRight
                      className="ml-auto h-4 w-4 text-gray-500 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </span>
                  <span className="text-xs text-gray-400">{m.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
