export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Layers, Plus, Users, Trash2, UserPlus, UserRound, UserRoundX, GraduationCap } from "lucide-react";
import { AccountNotice } from "@/components/account-notice";
import { AdminHeader } from "@/components/admin/admin-header";
import { PageHeader } from "@/components/ui/page-header";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { SortControl } from "@/components/admin/sort-control";
import { recordAudit } from "@/lib/audit";
import { deleteGroupCascade } from "@/lib/cascade-delete";

const LEVELS = ["Boshlangʻich (A2)", "Oʻrta (B1)", "Oʻrtadan yuqori (B2)", "Yuqori (C1)", "IELTS standart (6.0–6.5)", "IELTS yuqori (7.5+)"];

const GROUP_SORTS = [
  { value: "name", label: "Nom" },
  { value: "size", label: "Aʼzolar soni" },
  { value: "level", label: "Daraja" },
  { value: "teacher", label: "Oʻqituvchi" },
];

async function createGroup(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");

  const name = (formData.get("name") as string)?.trim();
  const teacherId = formData.get("teacherId") as string;
  const level = (formData.get("level") as string)?.trim();
  const schedule = (formData.get("schedule") as string)?.trim();
  if (!name || !teacherId) return;

  await db.group.create({
    data: { name, teacherId, level: level || null, schedule: schedule || null, description: `${level ?? ""} group` },
  });
  await recordAudit(
    { id: session.user.id, name: session.user.name, role: session.user.role },
    "Created group",
    `name=${name}`
  );
  revalidatePath("/admin/groups");
  redirect("/admin/groups?saved=1");
}

async function updateGroup(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");
  const id = formData.get("id") as string;
  const teacherId = formData.get("teacherId") as string;
  const level = (formData.get("level") as string)?.trim();
  const schedule = (formData.get("schedule") as string)?.trim();
  if (!id) return;
  await db.group.update({
    where: { id },
    data: { teacherId: teacherId || undefined, level: level || null, schedule: schedule || null },
  });
  revalidatePath("/admin/groups");
}

async function duplicateGroup(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");
  const id = formData.get("id") as string;
  const original = await db.group.findUnique({ where: { id } });
  if (!original) return;
  await db.group.create({
    data: {
      name: `${original.name} (nusxa)`,
      teacherId: original.teacherId,
      level: original.level,
      schedule: original.schedule,
      description: original.description,
    },
  });
  revalidatePath("/admin/groups");
  redirect("/admin/groups?saved=1");
}

async function deleteGroup(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");
  const id = formData.get("id") as string;
  if (!id) return;
  const group = await db.group.findUnique({ where: { id }, select: { name: true } });
  await deleteGroupCascade(id);
  await recordAudit(
    { id: session.user.id, name: session.user.name, role: session.user.role },
    "Deleted group",
    `name=${group?.name ?? "?"}`
  );
  revalidatePath("/admin/groups");
  redirect("/admin/groups?deleted=1");
}

/** Add a student who has no site account to a group's register. */
async function addRosterMember(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");

  const groupId = formData.get("groupId") as string;
  const fullName = (formData.get("fullName") as string)?.trim();
  const parentName = (formData.get("parentName") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim();
  const ageRaw = parseInt(formData.get("age") as string, 10);
  const age = Number.isFinite(ageRaw) && ageRaw > 0 && ageRaw < 120 ? ageRaw : null;
  const note = (formData.get("note") as string)?.trim();
  if (!groupId || !fullName) return;

  try {
    await db.rosterStudent.create({
      data: {
        groupId,
        fullName,
        parentName: parentName || null,
        phone: phone || null,
        age,
        note: note || null,
      },
    });
    await recordAudit(
      { id: session.user.id, name: session.user.name, role: session.user.role },
      "Added roster student",
      `name=${fullName} groupId=${groupId}`
    );
  } catch {
    /* table may not be migrated yet — never crash the panel */
  }
  revalidatePath("/admin/groups");
}

async function deleteRosterMember(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");
  const id = formData.get("id") as string;
  if (!id) return;
  try {
    const m = await db.rosterStudent.findUnique({ where: { id }, select: { fullName: true } });
    await db.rosterStudent.delete({ where: { id } });
    await recordAudit(
      { id: session.user.id, name: session.user.name, role: session.user.role },
      "Removed roster student",
      `name=${m?.fullName ?? "?"}`
    );
  } catch {
    /* ignore */
  }
  revalidatePath("/admin/groups");
}

interface RosterMemberRow {
  id: string;
  fullName: string;
  parentName: string | null;
  phone: string | null;
  age: number | null;
  note: string | null;
}

type GroupWithMembers = {
  id: string;
  name: string;
  level: string | null;
  teacherId: string;
  schedule: string | null;
  teacher: { user: { name: string | null } } | null;
  students: { id: string; level: string | null; totalPoints: number; user: { name: string | null; email: string } }[];
  rosterMembers: RosterMemberRow[];
};

export default async function AdminGroupsPage(
  props: {
    searchParams: Promise<{ saved?: string; deleted?: string; sort?: string }>;
  }
) {
  const searchParams = (await props.searchParams) ?? {};
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role !== "ADMIN") {
    return <AccountNotice title="Faqat adminlar uchun" message="Bu boʻlim faqat administratorlar uchun." />;
  }

  let groups: GroupWithMembers[] = [];
  let teachers: { id: string; user: { name: string | null } }[] = [];
  try {
    [groups, teachers] = await Promise.all([
      db.group.findMany({
        include: {
          teacher: { select: { user: { select: { name: true } } } },
          students: {
            select: { id: true, level: true, totalPoints: true, user: { select: { name: true, email: true } } },
          },
          rosterMembers: {
            select: { id: true, fullName: true, parentName: true, phone: true, age: true, note: true },
          },
        },
      }),
      db.teacher.findMany({ select: { id: true, user: { select: { name: true } } } }),
    ]);
  } catch {
    // `rosterMembers` relation not migrated yet — fall back so the page still works.
    [groups, teachers] = await Promise.all([
      db.group
        .findMany({
          include: {
            teacher: { select: { user: { select: { name: true } } } },
            students: {
              select: { id: true, level: true, totalPoints: true, user: { select: { name: true, email: true } } },
            },
          },
        })
        .then((gs) => gs.map((g) => ({ ...g, rosterMembers: [] as RosterMemberRow[] }))),
      db.teacher.findMany({ select: { id: true, user: { select: { name: true } } } }),
    ]);
  }

  // --- Professional, deterministic ordering (server-side, from ?sort=) ---
  const collator = new Intl.Collator("uz");
  const memberCount = (g: GroupWithMembers) => g.students.length + g.rosterMembers.length;
  const sort = searchParams.sort ?? "name";
  const sorted = [...groups].sort((a, b) => {
    if (sort === "size") return memberCount(b) - memberCount(a) || collator.compare(a.name, b.name);
    if (sort === "level") return collator.compare(a.level ?? "яяя", b.level ?? "яяя") || collator.compare(a.name, b.name);
    if (sort === "teacher")
      return collator.compare(a.teacher?.user?.name ?? "яяя", b.teacher?.user?.name ?? "яяя") || collator.compare(a.name, b.name);
    return collator.compare(a.name, b.name);
  });

  const teacherOptions = [...teachers].sort((a, b) => collator.compare(a.user.name ?? "", b.user.name ?? ""));

  const totalRegistered = groups.reduce((s, g) => s + g.students.length, 0);
  const totalRoster = groups.reduce((s, g) => s + g.rosterMembers.length, 0);

  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto px-4 py-4 sm:py-6 max-w-4xl">
        <AdminHeader user={{ name: session.user.name ?? "Admin", email: session.user.email ?? "" }} />
        <PageHeader
          back={{ href: "/admin/dashboard", label: "Admin paneliga qaytish" }}
          icon={Layers}
          iconClassName="text-averna-purple"
          title={<>Guruhlarni <span className="neon-text-purple">boshqarish</span></>}
          subtitle="Guruhlar yarating, oʻqituvchi biriktiring, hamda har bir guruhning toʻliq oʻquvchilar roʻyxatini yuriting — saytga kirmaydigan kichik oʻquvchilar ham."
        />

        {searchParams.saved && <div className="mb-6 p-3 rounded-lg bg-averna-neon/10 border border-averna-neon/30 text-averna-neon">✓ Guruh yaratildi!</div>}
        {searchParams.deleted && <div className="mb-6 p-3 rounded-lg bg-averna-neon/10 border border-averna-neon/30 text-averna-neon">✓ Guruh oʻchirildi.</div>}

        {/* Create group */}
        <Card className="glass border-averna-purple/30 mb-6">
          <CardHeader><CardTitle className="flex items-center gap-2 text-averna-purple"><Plus className="h-5 w-5" /> Yangi guruh</CardTitle></CardHeader>
          <CardContent>
            <form action={createGroup} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="name">Guruh nomi *</Label>
                <Input id="name" name="name" placeholder="masalan, IELTS Advanced — Kechki" className="bg-background/50" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="teacherId">Oʻqituvchi *</Label>
                <select id="teacherId" name="teacherId" required className="w-full rounded-md border border-input bg-background/60 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-averna-purple">
                  {teacherOptions.map((t) => <option key={t.id} value={t.id} className="bg-averna-dark">{t.user.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="level">Daraja</Label>
                <select id="level" name="level" className="w-full rounded-md border border-input bg-background/60 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-averna-cyan">
                  <option value="" className="bg-averna-dark">— Daraja —</option>
                  {LEVELS.map((l) => <option key={l} value={l} className="bg-averna-dark">{l}</option>)}
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="schedule">Jadval</Label>
                <Input id="schedule" name="schedule" placeholder="masalan, Dush, Chor, Jum · 18:00–20:00" className="bg-background/50" />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full neon-button bg-averna-primary hover:bg-averna-light">Guruh yaratish</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Existing groups */}
        <Card className="glass border-averna-cyan/30">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-averna-cyan">Barcha guruhlar ({groups.length})</CardTitle>
              {groups.length > 1 && <SortControl options={GROUP_SORTS} />}
            </div>
            <p className="text-xs text-gray-400">
              Jami {totalRegistered + totalRoster} ta oʻquvchi — {totalRegistered} ta hisobli, {totalRoster} ta hisobsiz.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {sorted.length === 0 ? (
              <p className="text-gray-400 text-sm">Hozircha guruhlar yoʻq.</p>
            ) : (
              sorted.map((g) => (
                <GroupCard key={g.id} g={g} teachers={teacherOptions} />
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/** One group: settings, plus its full, collapsible roster (registered members
 *  and account-less roster students together). Server component. */
function GroupCard({
  g,
  teachers,
}: {
  g: GroupWithMembers;
  teachers: { id: string; user: { name: string | null } }[];
}) {
    const collator = new Intl.Collator("uz");
    const count = g.students.length + g.rosterMembers.length;
    const field = (name: string) => `group-${g.id}-${name}`;
    const input = "min-h-11 w-full rounded-md border border-input bg-background/70 px-2.5 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink";

    // One merged, alphabetical member list — the truthful roster, with each row
    // marked as having an account or not.
    const members = [
      ...g.students.map((s) => ({
        key: `acc-${s.id}`,
        name: s.user.name ?? "Nomsiz",
        account: true as const,
        sub: `${s.user.email}${s.level ? ` · ${s.level}` : ""} · ${s.totalPoints} ball`,
        rosterId: null as string | null,
      })),
      ...g.rosterMembers.map((m) => ({
        key: `ros-${m.id}`,
        name: m.fullName,
        account: false as const,
        sub: [m.age ? `${m.age} yosh` : null, m.parentName ? `ota-ona: ${m.parentName}` : null, m.phone, m.note]
          .filter(Boolean)
          .join(" · "),
        rosterId: m.id,
      })),
    ].sort((a, b) => collator.compare(a.name, b.name));

    return (
      <section aria-labelledby={field("name")} className="min-w-0 rounded-xl border border-line bg-white/5">
        {/* Group settings */}
        <form action={updateGroup} aria-label={`${g.name}: guruh sozlamalari`} className="space-y-3 p-3">
          <input type="hidden" name="id" value={g.id} />
          <div className="flex items-center justify-between gap-2">
            <h3 id={field("name")} className="min-w-0 break-words text-base font-semibold text-ink">{g.name}</h3>
            <span className="text-xs text-gray-400 flex items-center gap-1 shrink-0"><Users className="h-3 w-3" /> {count}</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={field("teacher")}>Oʻqituvchi</Label>
              <select id={field("teacher")} name="teacherId" defaultValue={g.teacherId} className={input} required>
                {teachers.map(t => <option key={t.id} value={t.id} className="bg-background">{t.user.name}</option>)}
              </select>
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={field("level")}>Daraja</Label>
              <select id={field("level")} name="level" defaultValue={g.level ?? ""} className={input}>
                <option value="" className="bg-background">Belgilanmagan</option>
                {LEVELS.map(l => <option key={l} value={l} className="bg-background">{l}</option>)}
              </select>
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={field("schedule")}>Jadval</Label>
              <Input id={field("schedule")} name="schedule" defaultValue={g.schedule ?? ""} placeholder="Dush, Chor, Jum · 18:00–20:00" className="min-h-11 bg-background/70" />
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button type="submit" size="sm" variant="outline" className="min-h-11">Oʻzgarishlarni saqlash</Button>
            <button type="submit" formAction={duplicateGroup} className="min-h-11 rounded-md border border-line px-3 py-1.5 text-sm text-ink hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink">
              Nusxalash
            </button>
            <ConfirmButton
              formAction={deleteGroup}
              message={`"${g.name}" guruhini oʻchirasizmi? Uning uy vazifalari, davomat va dars yozuvlari olib tashlanadi, ${g.students.length} ta hisobli oʻquvchi biriktirilmagan holatga oʻtadi (oʻchirilmaydi), va ${g.rosterMembers.length} ta hisobsiz oʻquvchi roʻyxatdan oʻchiriladi. Buni qaytarib boʻlmaydi.`}
              title="Guruhni oʻchirish"
              className="min-h-11 rounded-md border border-red-500/30 px-3 py-1.5 text-sm text-red-400 hover:bg-red-500/10 sm:ml-auto"
            >
              <Trash2 className="h-3.5 w-3.5" /> Oʻchirish
            </ConfirmButton>
          </div>
        </form>

        {/* Full roster — collapsible so the page stays tidy with many groups */}
        <details className="group border-t border-white/10">
          <summary className="flex min-h-11 flex-wrap items-center justify-between gap-2 px-3 py-2 cursor-pointer list-none text-sm text-ink-soft hover:text-ink select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink">
            <span className="inline-flex items-center gap-2">
              <Users className="h-4 w-4 text-averna-cyan" />
              Oʻquvchilar roʻyxati ({count})
            </span>
            <span className="text-xs text-ink-muted group-open:hidden">koʻrsatish ▾</span>
            <span className="text-xs text-ink-muted hidden group-open:inline">yashirish ▴</span>
          </summary>

          <div className="px-3 pb-3 space-y-3">
            {members.length === 0 ? (
              <p className="text-sm text-ink-muted">Bu guruhda hali oʻquvchi yoʻq.</p>
            ) : (
              <ol className="space-y-1.5">
                {members.map((m, i) => (
                  <li
                    key={m.key}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-background/55 px-2.5 py-2"
                  >
                    <span className="w-5 shrink-0 text-right text-[11px] tabular-nums text-gray-500">{i + 1}.</span>
                    {m.account ? (
                      <UserRound className="h-3.5 w-3.5 shrink-0 text-averna-neon" />
                    ) : (
                      <UserRoundX className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    )}
                    <div className="min-w-0 flex-1 basis-[calc(100%-4.5rem)] sm:basis-auto">
                      <p className="break-words text-sm text-ink">{m.name}</p>
                      {m.sub && <p className="break-words text-xs text-ink-muted">{m.sub}</p>}
                    </div>
                    <span
                      className={
                        m.account
                          ? "shrink-0 text-[10px] px-1.5 py-0.5 rounded-full border border-averna-neon/40 bg-averna-neon/10 text-averna-neon"
                          : "shrink-0 text-[10px] px-1.5 py-0.5 rounded-full border border-amber-400/40 bg-amber-400/10 text-amber-300"
                      }
                    >
                      {m.account ? "hisob bor" : "hisobsiz"}
                    </span>
                    {m.rosterId && (
                      <form action={deleteRosterMember} className="shrink-0">
                        <input type="hidden" name="id" value={m.rosterId} />
                        <ConfirmButton
                          message={`"${m.name}"ni roʻyxatdan oʻchirasizmi?`}
                          title={`${m.name}: roʻyxatdan oʻchirish`}
                          className="size-11 rounded-md border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </ConfirmButton>
                      </form>
                    )}
                  </li>
                ))}
              </ol>
            )}

            {/* Add an account-less student to this group's register */}
            <form
              action={addRosterMember}
              className="rounded-md border border-dashed border-white/15 bg-white/[0.02] p-2.5 space-y-2"
            >
              <input type="hidden" name="groupId" value={g.id} />
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-averna-cyan">
                <UserPlus className="h-3.5 w-3.5" /> Hisobsiz oʻquvchi qoʻshish
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5"><Label htmlFor={field("fullName")}>Toʻliq ism *</Label><Input id={field("fullName")} name="fullName" required className="min-h-11 bg-background/70" /></div>
                <div className="space-y-1.5"><Label htmlFor={field("age")}>Yosh</Label><Input id={field("age")} name="age" type="number" min="1" max="119" className="min-h-11 bg-background/70" /></div>
                <div className="space-y-1.5"><Label htmlFor={field("phone")}>Telefon</Label><Input id={field("phone")} name="phone" type="tel" className="min-h-11 bg-background/70" /></div>
                <div className="space-y-1.5"><Label htmlFor={field("parent")}>Ota-ona ismi</Label><Input id={field("parent")} name="parentName" className="min-h-11 bg-background/70" /></div>
                <div className="space-y-1.5 sm:col-span-2"><Label htmlFor={field("note")}>Izoh (ixtiyoriy)</Label><Input id={field("note")} name="note" className="min-h-11 bg-background/70" /></div>
              </div>
              <Button type="submit" size="sm" variant="outline" className="min-h-11">
                Roʻyxatga qoʻshish
              </Button>
            </form>
          </div>
        </details>
      </section>
    );
}
