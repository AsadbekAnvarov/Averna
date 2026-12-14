import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { boundedJson } from "@/lib/security/json-body";
import { trustedMutation } from "@/lib/security/same-origin";
import { requestSchema, ChangeError } from "@/lib/change-control/contracts";
import { executeChange } from "@/lib/change-control/service";

export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  if (!trustedMutation(request)) return json({ error: "forbidden" }, 403);
  try {
    const user = (await auth())?.user;
    if (!user?.id || user.role !== "ADMIN") return json({ error: "forbidden" }, 403);
    const input = requestSchema.safeParse(await boundedJson(request, 4096).catch(() => null));
    if (!input.success) return json({ error: "invalid" }, 400);
    const result = await executeChange(user.id, input.data);
    if (result.saved) {
      // The write and its audit entry already committed. A cache failure must not invite another write.
      for (const path of ["/admin/change-control", "/admin/logs", "/admin/groups", "/admin/dashboard",
        "/teacher/dashboard", "/teacher/calendar", "/dashboard", "/calendar", "/schedule", "/api/calendar/ics"]) {
        try { revalidatePath(path); } catch { /* these views are dynamic on reload */ }
      }
    }
    return json(result);
  } catch (e) {
    if (e instanceof ChangeError) return json({ error: e.code }, e.status);
    if ((e as { code?: string } | null)?.code === "P2034") return json({ error: "stale" }, 409);
    return json({ error: "unavailable" }, 503);
  }
}
