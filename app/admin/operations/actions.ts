"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { operationsAdmin } from "@/lib/admin-operations";
import { pendingReviews } from "@/lib/admin-attendance-review";
import { reserveLimits } from "@/lib/security/rate-limit";

export async function reviewAttendance(form: FormData) {
  const user = await operationsAdmin();
  if (!user) redirect("/auth/signin");
  const id = String(form.get("id") ?? "");
  const key = String(form.get("key") ?? "");
  const page = String(form.get("page") ?? "1");
  const back = "/admin/operations?reviews=" + (/^[1-9]\d{0,3}$/.test(page) ? page : "1");
  if (!/^[\w-]{1,80}$/.test(id) || !/^[0-9a-f]{64}$/.test(key)) redirect(back + "&review=stale#attendance");
  const limit = await reserveLimits([{ key: "admin:attendance-review:" + user.id, limit: 100, seconds: 900 }]);
  if (!limit.ok) redirect(back + "&review=retry#attendance");
  const current = await pendingReviews(new Date(), 1, id);
  if (!current.reviews.some(row => row.id === id && row.key === key)) redirect(back + "&review=stale#attendance");
  // This is the only write. Never update attendance, send a message, or label
  // the student. A stable, opaque primary key makes a double submit a no-op.
  const saved = await db.auditLog.createMany({
    data: [{
      id: "review-" + key, actorId: user.id, actorName: user.name || "Admin",
      role: "ADMIN", action: "Reviewed attendance change",
    }],
    skipDuplicates: true,
  });
  revalidatePath("/admin/operations");
  redirect(back + (saved.count ? "&review=done" : "&review=stale") + "#attendance");
}
