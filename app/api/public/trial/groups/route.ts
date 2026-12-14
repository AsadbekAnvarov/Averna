import { NextResponse } from "next/server";
import { publicTrialGroups } from "@/lib/trial-groups";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ groups: await publicTrialGroups() }, {
    headers: { "Cache-Control": "public, max-age=30, s-maxage=60" },
  });
}
