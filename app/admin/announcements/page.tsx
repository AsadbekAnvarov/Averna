export const dynamic = "force-dynamic";
// Telegram copies (up to 45 s of sending after the response) rely on the project default duration (300 s with Fluid).

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Megaphone, Send } from "lucide-react";
import { AccountNotice } from "@/components/account-notice";
import { AdminHeader } from "@/components/admin/admin-header";
import { PageHeader } from "@/components/ui/page-header";
import { notifyUsers, TELEGRAM_BULK_BUDGET_MAX_MS } from "@/lib/notifications";
import { formatDateTime } from "@/lib/utils";

async function postGlobal(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");

  const title = (formData.get("title") as string)?.trim();
  const body = (formData.get("body") as string)?.trim();
  if (!title || !body || formData.get("confirmAudience") !== "yes") return;

  await db.announcement.create({
    data: { authorId: session.user.id, authorName: session.user.name ?? "Admin", scope: "ALL", title, body },
  });

  // Notify everyone
  const users = await db.user.findMany({ select: { id: true } });
  await notifyUsers(
    users.map((u) => u.id),
    {
      type: "system",
      title: `📣 ${title}`,
      message: body.length > 80 ? body.slice(0, 80) + "…" : body,
      link: "/notifications",
    },
    { telegramBudgetMs: TELEGRAM_BULK_BUDGET_MAX_MS }
  );

  revalidatePath("/admin/announcements");
  redirect("/admin/announcements?saved=1");
}

export default async function AdminAnnouncementsPage(props: { searchParams: Promise<{ saved?: string }> }) {
  const searchParams = (await props.searchParams) ?? {};
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role !== "ADMIN") {
    return <AccountNotice title="Faqat adminlar uchun" message="Bu boʻlim faqat administratorlar uchun." />;
  }

  const recent = await db.announcement.findMany({
    where: { scope: "ALL" },
    orderBy: { createdAt: "desc" },
    take: 15,
  });

  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto px-4 py-4 sm:py-6 max-w-3xl">
        <AdminHeader user={{ name: session.user.name ?? "Admin", email: session.user.email ?? "" }} />
        <PageHeader
          back={{ href: "/admin/dashboard", label: "Admin paneliga qaytish" }}
          icon={Megaphone}
          iconClassName="text-averna-neon"
          title="Umumiy eʼlonlar"
          subtitle="Markazdagi hammaga — barcha oʻquvchilar va oʻqituvchilarga xabar yuboring."
        />

        {searchParams.saved && <div role="status" className="mb-6 rounded-lg border border-line bg-white/5 p-3 text-ink">Umumiy eʼlon joylandi.</div>}

        <Card className="glass border-averna-neon/30 mb-6">
          <CardHeader><CardTitle className="flex items-center gap-2 text-averna-neon"><Send className="h-5 w-5" /> Yangi umumiy eʼlon</CardTitle></CardHeader>
          <CardContent>
            <form action={postGlobal} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Sarlavha</Label>
                <Input id="title" name="title" placeholder="masalan, Bayram kuni markaz yopiq" className="bg-background/50" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="body">Xabar</Label>
                <textarea id="body" name="body" rows={4} placeholder="Hamma uchun eʼloningizni yozing..."
                  className="w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-averna-neon" required />
              </div>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-line bg-white/5 p-3 text-sm text-ink-soft">
                <input type="checkbox" name="confirmAudience" value="yes" required className="mt-0.5 size-4 shrink-0 accent-brand" />
                Bu eʼlon barcha foydalanuvchilarga yuborilishini tasdiqlayman. Ulangan Telegram hisoblarida ham bildirishnoma chiqishi mumkin.
              </label>
              <Button type="submit" className="min-h-11 w-full">Hammaga yuborish</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader><CardTitle className="text-white">Soʻnggi eʼlonlar</CardTitle></CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-gray-400 text-sm">Hozircha umumiy eʼlonlar yoʻq.</p>
            ) : (
              <div className="space-y-3">
                {recent.map((a) => (
                  <div key={a.id} className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <p className="text-white font-medium">{a.title}</p>
                    <p className="text-sm text-gray-400 mt-1 whitespace-pre-line break-words">{a.body}</p>
                    <p className="mt-1 text-xs text-ink-muted">muallif: {a.authorName} · {formatDateTime(a.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
