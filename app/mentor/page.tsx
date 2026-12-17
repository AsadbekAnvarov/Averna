import { redirect } from "next/navigation";

/**
 * The separate "AI Mentor" chat was merged into Averna AI, the one general
 * chat on /coach (it answers grammar, vocabulary and IELTS questions too, and
 * uses the student's own data). Old links and bookmarks land there.
 */
export default function MentorPage() {
  redirect("/coach#averna-ai");
}
