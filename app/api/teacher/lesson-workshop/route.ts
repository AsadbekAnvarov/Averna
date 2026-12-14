import { groupIdSchema, json, launchSchema, withTicketAccess } from "@/lib/lesson-workshop/exit-api";
import { openTicket, reports } from "@/lib/lesson-workshop/exit-store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withTicketAccess(request, "TEACHER", async (userId) => {
    const group = groupIdSchema.safeParse(new URL(request.url).searchParams.get("group"));
    if (!group.success) return json({ error: "Choose a group." }, 400);
    return json({ reports: await reports(userId, group.data) });
  });
}

export function POST(request: Request) {
  return withTicketAccess(request, "TEACHER", async (userId) => {
    const input = launchSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) return json({ error: "Check the question, three different options and answer key." }, 400);
    const outcome = await openTicket(userId, input.data);
    if (outcome === "forbidden") return json({ error: "Choose one of your own groups." }, 403);
    if (outcome === "conflict") return json({ error: "A ticket was already opened. Check the latest results." }, 409);
    return json({ opened: input.data.id }, 201);
  });
}
