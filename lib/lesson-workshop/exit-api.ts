import { z } from "zod";
import { auth } from "@/lib/auth";
import { ticketsEnabled } from "./exit-store";
import { validQuestion } from "./exit-ticket";

export const groupIdSchema = z.string().trim().min(1).max(160);
export const launchSchema = z.object({
  groupId: groupIdSchema, id: z.string().uuid(), approve: z.literal(true),
  prompt: z.string().trim().min(3).max(800),
  options: z.array(z.string().trim().min(1).max(200)).length(3),
  correctIndex: z.number().int().min(0).max(2),
}).strict().refine(validQuestion);
export const answerSchema = z.object({
  id: z.string().uuid(), choice: z.number().int().min(0).max(2),
}).strict();

export function json(data: object, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function withTicketAccess(request: Request, role: "TEACHER" | "STUDENT", run: (userId: string) => Promise<Response>) {
  if (!ticketsEnabled()) return json({ error: "Exit tickets are not enabled." }, 404);
  try {
    const session = await auth();
    if (!session?.user?.id) return json({ error: "Sign in again." }, 401);
    if (session.user.role !== role) return json({ error: "This account cannot access this view." }, 403);
    if (request.method === "POST") {
      const origin = request.headers.get("origin");
      if ((origin && origin !== new URL(request.url).origin) || request.headers.get("sec-fetch-site") === "cross-site") {
        return json({ error: "Open this page in Averna first." }, 403);
      }
      if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
        return json({ error: "Expected a JSON request." }, 415);
      }
      if (Number(request.headers.get("content-length")) > 16000) return json({ error: "Request too large." }, 413);
    }
    return await run(session.user.id);
  } catch {
    return json({ error: "Exit tickets are unavailable. Refresh to check the current status." }, 503);
  }
}
