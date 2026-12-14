import { answerSchema, json, withTicketAccess } from "@/lib/lesson-workshop/exit-api";
import { answerTicket, currentTicket } from "@/lib/lesson-workshop/exit-store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withTicketAccess(request, "STUDENT", async (userId) => json({ ticket: await currentTicket(userId) }));
}

export function POST(request: Request) {
  return withTicketAccess(request, "STUDENT", async (userId) => {
    const input = answerSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) return json({ error: "Select one answer." }, 400);
    if (!(await answerTicket(userId, input.data.id, input.data.choice))) {
      return json({ error: "This ticket has closed, is unavailable or has already been answered. Refresh to check." }, 409);
    }
    return json({ recorded: input.data.id }, 201);
  });
}
