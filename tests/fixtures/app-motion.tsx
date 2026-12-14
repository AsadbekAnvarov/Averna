import { useState } from "react";
import { createRoot } from "react-dom/client";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";
import { HubNav } from "@/components/ui/hub-nav";
import { AppSidebar } from "@/components/layout/app-sidebar";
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

createRoot(document.getElementById("root")!).render(<App />);
