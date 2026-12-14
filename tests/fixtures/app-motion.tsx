import { useState } from "react";
import { createRoot } from "react-dom/client";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardPreferences } from "@/components/dashboard/dashboard-preferences";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TodaySession } from "@/components/session/today-session";
import { useSearchParams } from "next/navigation";
import theme from "@/components/dashboard/student-theme.module.css";
import { HubNav } from "@/components/ui/hub-nav";
import { AppSidebar, AppShell } from "@/components/layout/app-sidebar";
import { PanelTabs } from "@/components/panel-tabs";
import { QuestionGroupView } from "@/components/exam/question-group";
import { EvidenceActions, EvidenceScope } from "@/components/exam/results/evidence";
import type { ExamAnswers, ClientGroup } from "@/lib/ielts/types";

const group: ClientGroup = {
  kind: "tfng", instructions: "Do these statements agree with the passage?",
  questions: [{ n: 1, text: "City farms reuse abandoned warehouses." }],
};
const tabs = [
  { key: "overview", label: "Staff overview", icon: "overview", active: "bg-averna-cyan/15 text-white" },
  { key: "insights", label: "Staff insights", icon: "insights", active: "bg-averna-cyan/15 text-white" },
];

const simulatedStudent = { name: "Synthetic Student", email: "synthetic@example.test", image: null };
const widgetNames: Record<string, [string, string]> = {
  home: ["Homework", "Streak"],
  learn: ["Practice Studio", "Reading & vocabulary"],
  progress: ["Band forecast", "Your skills"],
  class: ["My class", "Teacher messages"],
  fun: ["Word games", "Daily rewards"],
};

function SampleStudentDashboard() {
  const tab = useSearchParams().get("tab") || "home";
  const [first, second] = widgetNames[tab] ?? widgetNames.home;
  return (
    <AppShell>
      <div className={theme.root} data-student-dashboard="">
        <main className="container relative z-10 mx-auto max-w-7xl px-4 pb-8 pt-3 sm:pt-5 lg:pb-6">
          <DashboardHeader user={simulatedStudent} tools={<DashboardPreferences />} />
          <DashboardTabs>
            {tab === "home" && <TodaySession
              facts={{
                dayKey: "2026-12-15", now: Date.parse("2026-12-15T12:00:00+05:00"), seed: 7,
                targetBand: 7, dueWords: 4, homework: null, homeworkDoneToday: [],
                skills: [], tasks: { READING: [], WRITING: [], LISTENING: [], SPEAKING: [] }, activities: [],
              }}
              firstName="Synthetic" streak={4} greeting="Good morning"
            />}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[first, second].map(name => <Card className="glass" key={name}>
                <CardHeader>
                  <CardTitle>{name}</CardTitle>
                  <CardDescription className="text-gray-400">Your next step, at a glance.</CardDescription>
                </CardHeader>
                <CardContent className="text-white">Synthetic practice details</CardContent>
              </Card>)}
            </div>
          </DashboardTabs>
        </main>
      </div>
    </AppShell>
  );
}

function App() {
  const [answers, setAnswers] = useState<ExamAnswers>({});
  return (
    <>
      <AppSidebar />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-16 lg:ml-64">
        <DashboardTabs><p>Student panel content stays visible.</p></DashboardTabs>
        <HubNav hub="progress" label="Progress sections" />
        <PanelTabs tabs={tabs} content={{ overview: <p>Overview content</p>, insights: <p>Insights content</p> }} storageKey="synthetic-app-tabs" />
        <QuestionGroupView
          group={group} skill="READING" answers={answers} flagged={new Set()}
          onAnswer={(n, v) => setAnswers(old => ({ ...old, [n]: v }))} onToggleFlag={() => {}}
        />
        <EvidenceScope no={1} doc={{ kind: "passage", title: "City farms", words: 20, paragraphs: [{ text: "Some city farms reuse abandoned warehouses." }] }}>
          <EvidenceActions n={1} span={{ paragraphIndex: 0, start: 0, end: 42, source: "derived" }} />
        </EvidenceScope>
      </main>
    </>
  );
}

const mode = new URLSearchParams(location.search).get("fixture");
createRoot(document.getElementById("root")!).render(mode === "student-emerald" ? <SampleStudentDashboard /> : <App />);
