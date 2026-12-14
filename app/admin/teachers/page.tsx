export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { hash } from "bcryptjs";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GraduationCap, Plus, Users, Layers, Trash2 } from "lucide-react";
import { AccountNotice } from "@/components/account-notice";
import { AdminHeader } from "@/components/admin/admin-header";
import { PageHeader } from "@/components/ui/page-header";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { SortControl } from "@/components/admin/sort-control";
import { recordAudit } from "@/lib/audit";
import { deleteTeacherCascade } from "@/lib/cascade-delete";
import { normalizeUsername, usernameProblem } from "@/lib/account/username-rules";
import { isUniqueViolationOn } from "@/lib/account/username";

const TEACHER_SORTS = [
  { value: "name", label: "Ism" },
  { value: "students", label: "Oʻquvchilar" },
  { value: "groups", label: "Guruhlar" },
  { value: "band", label: "IELTS bali" },
  { value: "new", label: "Yangi" },
];

async function addTeacher(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");

  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  // Optional: the teacher can also choose one later in their profile.
  const username = normalizeUsername((formData.get("username") as string) || "");
  const password = (formData.get("password") as string) || "";
  const specialty = (formData.get("specialty") as string)?.trim();
  const bandRaw = parseFloat(formData.get("ieltsBand") as string);
  const ieltsBand = Number.isFinite(bandRaw) ? Math.min(9, Math.max(0, bandRaw)) : null;
  const isSecond = formData.get("isSecond") === "on";
  if (!name || !email || password.length < 6) {
    redirect("/admin/teachers?error=invalid");
  }

  if (username && usernameProblem(username)) redirect("/admin/teachers?error=username_invalid");

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) redirect("/admin/teachers?error=exists");
  if (username && (await db.user.findUnique({ where: { username }, select: { id: true } }))) {
    redirect("/admin/teachers?error=username_taken");
  }

  let user: { id: string };
  try {
    user = await db.user.create({
      data: {
        name,
        email,
        ...(username ? { username } : {}),
        password: await hash(password, 12),
        role: "TEACHER",
        emailVerified: new Date(),
      },
    });
  } catch (e) {
    // Taken between the check and the insert.
    if (isUniqueViolationOn(e, "username")) redirect("/admin/teachers?error=username_taken");
    if (isUniqueViolationOn(e, "email")) redirect("/admin/teachers?error=exists");
    throw e;
  }
  await db.teacher.create({
    data: { userId: user.id, specialty: specialty || null, ieltsBand, isSecondTeacher: isSecond },
  });
  await recordAudit(
    { id: session.user.id, name: session.user.name, role: session.user.role },
    "Created teacher",
    `name=${name} email=${email}${username ? ` username=${username}` : ""}`
  );

  revalidatePath("/admin/teachers");
  redirect("/admin/teachers?saved=1");
}

async function updateTeacherBand(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");

  const teacherId = formData.get("teacherId") as string;
  const bandRaw = parseFloat(formData.get("ieltsBand") as string);
  const ieltsBand = Number.isFinite(bandRaw) ? Math.min(9, Math.max(0, bandRaw)) : null;
  if (!teacherId) return;

  await db.teacher.update({ where: { id: teacherId }, data: { ieltsBand } });
  revalidatePath("/admin/teachers");
}

async function deleteTeacher(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");

  const teacherId = formData.get("teacherId") as string;
  if (!teacherId) return;

  const teacher = await db.teacher.findUnique({
    where: { id: teacherId },
    include: { user: { select: { name: true, email: true } } },
  });

  await deleteTeacherCascade(teacherId);
  await recordAudit(
    { id: session.user.id, name: session.user.name, role: session.user.role },
    "Deleted teacher",
    `name=${teacher?.user.name ?? "?"} email=${teacher?.user.email ?? "?"}`
  );

  revalidatePath("/admin/teachers");
  redirect("/admin/teachers?deleted=1");
}

export default async function AdminTeachersPage(
  props: { searchParams: Promise<{ saved?: string; error?: string; deleted?: string; sort?: string }> }
) {
  const searchParams = (await props.searchParams) ?? {};
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role !== "ADMIN") {
    return <AccountNotice title="Faqat adminlar uchun" message="Bu boʻlim faqat administratorlar uchun." />;
  }

  const teachersRaw = await db.teacher.findMany({
    include: {
      user: { select: { name: true, email: true, username: true } },
      groups: { include: { students: { select: { id: true } } } },
    },
    orderBy: { createdAt: "asc" },
  });

  // Professional, deterministic ordering driven by ?sort= (name is the default).
  const collator = new Intl.Collator("uz");
  const studentCount = (t: (typeof teachersRaw)[number]) => t.groups.reduce((s, g) => s + g.students.length, 0);
  const sort = searchParams.sort ?? "name";
  const teachers = [...teachersRaw].sort((a, b) => {
    if (sort === "students") return studentCount(b) - studentCount(a) || collator.compare(a.user.name ?? "", b.user.name ?? "");
    if (sort === "groups") return b.groups.length - a.groups.length || collator.compare(a.user.name ?? "", b.user.name ?? "");
    if (sort === "band") return (b.ieltsBand ?? -1) - (a.ieltsBand ?? -1) || collator.compare(a.user.name ?? "", b.user.name ?? "");
    if (sort === "new") return 0; // already createdAt asc; reverse below
    return collator.compare(a.user.name ?? "", b.user.name ?? "");
  });
  if (sort === "new") teachers.reverse();

  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto px-4 py-4 sm:py-6 max-w-4xl">
        <AdminHeader user={{ name: session.user.name ?? "Admin", email: session.user.email ?? "" }} />
        <PageHeader
          back={{ href: "/admin/dashboard", label: "Admin paneliga qaytish" }}
          icon={GraduationCap}
          iconClassName="text-averna-purple"
          title={<>Oʻqituvchilarni <span className="neon-text-purple">boshqarish</span></>}
          subtitle="Oʻqituvchi qoʻshing hamda ularning guruhlari va oʻquvchilar sonini koʻring."
        />

        {searchParams.saved && <div className="mb-6 p-3 rounded-lg bg-averna-neon/10 border border-averna-neon/30 text-averna-neon">✓ Oʻqituvchi qoʻshildi!</div>}
        {searchParams.deleted && <div className="mb-6 p-3 rounded-lg bg-averna-neon/10 border border-averna-neon/30 text-averna-neon">✓ Oʻqituvchi oʻchirildi.</div>}
        {searchParams.error === "exists" && <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300">Bunday email bilan foydalanuvchi allaqachon mavjud.</div>}
        {searchParams.error === "invalid" && <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300">Barcha maydonlarni toʻldiring (parol ≥ 6 belgi).</div>}
        {searchParams.error === "username_taken" && <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300">Bu foydalanuvchi nomi allaqachon band — boshqasini tanlang.</div>}
        {searchParams.error === "username_invalid" && (
          <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300">
            Foydalanuvchi nomi notoʻgʻri: 3–30 ta belgi, faqat lotin harflari, raqamlar, _ va ., harf bilan boshlanadi (admin, averna… kabi nomlar band).
          </div>
        )}

        {/* Add teacher */}
        <Card className="glass border-averna-purple/30 mb-6">
          <CardHeader><CardTitle className="flex items-center gap-2 text-averna-purple"><Plus className="h-5 w-5" /> Oʻqituvchi qoʻshish</CardTitle></CardHeader>
          <CardContent>
            <form action={addTeacher} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Toʻliq ism</Label>
                <Input id="name" name="name" placeholder="masalan, Aziz Karimov" className="bg-background/50" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="teacher@averna.com" className="bg-background/50" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">Foydalanuvchi nomi (ixtiyoriy)</Label>
                <Input id="username" name="username" placeholder="masalan, aziz_karimov" autoCapitalize="none" spellCheck={false} className="bg-background/50" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Vaqtinchalik parol</Label>
                <Input id="password" name="password" type="password" autoComplete="new-password" minLength={6} placeholder="kamida 6 belgi" className="bg-background/50" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="specialty">Mutaxassislik</Label>
                <Input id="specialty" name="specialty" placeholder="masalan, Writing & Speaking" className="bg-background/50" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="ieltsBand">IELTS bali (0–9)</Label>
                <Input id="ieltsBand" name="ieltsBand" type="number" min="0" max="9" step="0.5" placeholder="masalan, 8.5" className="bg-background/50" />
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-300 sm:col-span-2">
                <input type="checkbox" name="isSecond" className="accent-averna-primary" />
                Ikkinchi oʻqituvchi (1-1 dars beradi)
              </label>
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full neon-button bg-averna-primary hover:bg-averna-light">Oʻqituvchi akkaunti yaratish</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Teacher list */}
        <Card className="glass border-averna-cyan/30">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-averna-cyan">Barcha oʻqituvchilar ({teachers.length})</CardTitle>
              {teachers.length > 1 && <SortControl options={TEACHER_SORTS} />}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {teachers.map((t) => {
              const students = t.groups.reduce((s, g) => s + g.students.length, 0);
              return (
                <div key={t.id} className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 break-words font-medium text-ink">
                        {t.user.name}
                        {t.ieltsBand != null && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-averna-neon/15 text-averna-neon border border-averna-neon/40 shrink-0">
                            IELTS {t.ieltsBand}
                          </span>
                        )}
                        {t.isSecondTeacher && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-averna-pink/20 text-averna-pink border border-averna-pink/30 shrink-0">1-on-1</span>}
                      </p>
                      <p className="break-words text-xs text-ink-muted">
                        {t.user.username ? `@${t.user.username} · ` : ""}
                        {t.user.email} · {t.specialty ?? "IELTS oʻqituvchisi"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="flex gap-3 text-xs text-gray-400">
                        <span className="flex items-center gap-1"><Layers className="h-3.5 w-3.5" /> {t.groups.length}</span>
                        <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {students}</span>
                      </div>
                      <form action={deleteTeacher}>
                        <input type="hidden" name="teacherId" value={t.id} />
                        <ConfirmButton
                          message={`${t.user.name}ni oʻchirasizmi? Uning guruhlari olib tashlanadi va ${students} ta oʻquvchi biriktirilmagan holatga oʻtadi (oʻchirilmaydi). Buni qaytarib boʻlmaydi.`}
                          title={`${t.user.name ?? "Oʻqituvchi"}: oʻchirish`}
                          className="size-11 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </ConfirmButton>
                      </form>
                    </div>
                  </div>
                  <form action={updateTeacherBand} aria-label={`${t.user.name ?? "Oʻqituvchi"}: IELTS balini tahrirlash`} className="mt-2 flex flex-wrap items-end gap-2 border-t border-line pt-2">
                    <input type="hidden" name="teacherId" value={t.id} />
                    <div className="space-y-1.5">
                      <Label htmlFor={`teacher-band-${t.id}`}>IELTS bali</Label>
                      <Input id={`teacher-band-${t.id}`} name="ieltsBand" type="number" min="0" max="9" step="0.5" defaultValue={t.ieltsBand ?? ""} placeholder="—" className="min-h-11 w-24 bg-background/70 text-sm" />
                    </div>
                    <Button type="submit" size="sm" variant="outline" className="min-h-11">Saqlash</Button>
                  </form>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
