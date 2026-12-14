import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { trustedMutation } from "@/lib/security/same-origin";
import { boundedJson } from "@/lib/security/json-body";
import { coverCommand, runCover } from "@/lib/teacher/cover";

export const dynamic = "force-dynamic";

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  if (!trustedMutation(request)) return reply({ error: "Untrusted origin." }, 403);
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "TEACHER") {
    return reply({ error: "Sign in with a teacher account." }, 403);
  }
  const raw = await boundedJson(request, 10_000).catch(() => null);
  const command = coverCommand.safeParse(raw);
  if (!command.success) return reply({ error: "Check the code and required fields." }, 400);
  try {
    const result = await runCover(session.user.id, command.data);
    return result ? reply(result) : reply({
      error: "This code or lesson is no longer available to this account. Check the details or start a new pairing.",
    }, 403);
  } catch {
    return reply({ error: "Cover is temporarily unavailable. Please try again." }, 503);
  }
}
