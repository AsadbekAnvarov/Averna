import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { trustedMutation } from "@/lib/security/same-origin";
import { boundedJson } from "@/lib/security/json-body";
import { reserveLimits } from "@/lib/security/rate-limit";
import { leadAuditAction, leadCommand, leadId, listAdminLeads, mutateAdminLead, searchLeadCommand } from "@/lib/admin-leads";
import { recordAudit } from "@/lib/audit";
export const dynamic = "force-dynamic";

const reply = (body: unknown, status = 200) => NextResponse.json(body, {
  status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
});

async function viewer() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id }, select: { id: true, role: true, name: true },
  });
  return user?.role === "ADMIN" ? user : null;
}

export async function GET(request: Request) {
  try {
    if (!await viewer()) return reply({ error: "Forbidden" }, 403);
    const focus = new URL(request.url).searchParams.get("lead");
    if (focus !== null && !leadId.safeParse(focus).success) return reply({ error: "Invalid request" }, 400);
    return reply(await listAdminLeads(focus ?? undefined));
  } catch {
    return reply({ error: "Qabul roʻyxatini yuklab boʻlmadi." }, 503);
  }
}

export async function POST(request: Request) {
  if (!trustedMutation(request)) return reply({ error: "Untrusted origin" }, 403);
  try {
    const user = await viewer();
    if (!user) return reply({ error: "Forbidden" }, 403);
    let raw: unknown;
    try { raw = await boundedJson(request, 10000); }
    catch { return reply({ error: "Invalid request" }, 400); }
    const search = searchLeadCommand.safeParse(raw);
    const limit = await reserveLimits([{
      key: (search.success ? "admin:lead-search:" : "admin:leads:") + user.id,
      limit: search.success ? 120 : 80, seconds: 900,
    }]);
    if (!limit.ok) return reply({ error: "Keyinroq qayta urinib koʻring." }, limit.unavailable ? 503 : 429);
    if (search.success) {
      // Keep search terms (including phone numbers) out of URLs and audit logs.
      const { q, stage, page } = search.data;
      try {
        return reply(await listAdminLeads(undefined, { q, stage, page }));
      } catch {
        return reply({ error: "Qidiruv natijalarini yuklab boʻlmadi. Qayta urinib koʻring." }, 503);
      }
    }
    const command = leadCommand.safeParse(raw);
    if (!command.success) return reply({ error: "Qabul maʼlumotlarini tekshiring." }, 400);
    const saved = await mutateAdminLead(command.data);
    if (saved === false) return reply({ error: "Ariza oʻzgargan yoki amal bajarilmadi. Holat, masʼul va vaqtni tekshirib, sahifani yangilang." }, 409);
    if (saved) await recordAudit(user, leadAuditAction(command.data), `leadId=${command.data.id}`);
    return reply({ ok: true });
  } catch {
    return reply({ error: "Saqlash tasdiqlanmadi. Xuddi shu soʻrovni qayta yuboring." }, 503);
  }
}
