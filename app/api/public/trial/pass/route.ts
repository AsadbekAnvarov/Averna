import { NextResponse } from "next/server";
import { trustedMutation } from "@/lib/security/same-origin";
import { boundedJson } from "@/lib/security/json-body";
import { verifiedPass } from "@/lib/trial-pass";

export const dynamic = "force-dynamic";
const respond = (data: object, status: number) => NextResponse.json(data, {
  status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
});

export async function POST(request: Request) {
  if (!trustedMutation(request)) return respond({}, 403);
  const body = await boundedJson(request, 2048).catch(() => null);
  if (!body || typeof body !== "object" || !("token" in body) || typeof body.token !== "string") return respond({}, 404);
  try {
    const pass = await verifiedPass(body.token);
    return pass ? respond(pass, 200) : respond({}, 404);
  } catch {
    return respond({}, 503);
  }
}
