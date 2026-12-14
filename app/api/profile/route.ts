import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getGlobalRank, getGroupRank } from "@/lib/db-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireAuth();

    const student = await db.student.findUnique({
      where: { userId: user.id },
      include: {
        user: { select: { name: true, email: true, image: true } },
        group: { select: { name: true, level: true, schedule: true } },
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Rank computed on read (indexed counts) rather than a maintained column.
    const [globalRank, groupRank] = await Promise.all([
      getGlobalRank(student.totalPoints),
      student.groupId ? getGroupRank(student.groupId, student.totalPoints) : Promise.resolve(0),
    ]);

    return NextResponse.json({
      name: student.user.name || "",
      email: student.user.email,
      image: student.user.image || "",
      personalGoal: student.personalGoal || "",
      level: student.level || "",
      phone: student.phone || "",
      nativeLanguage: student.nativeLanguage || "",
      targetBand: student.targetBand || "",
      bio: student.bio || "",
      groupName: student.group?.name || "",
      groupLevel: student.group?.level || "",
      groupSchedule: student.group?.schedule || "",
      totalPoints: student.totalPoints,
      currentStreak: student.currentStreak,
      longestStreak: student.longestStreak,
      globalRank,
      groupRank,
    });
  } catch (error: any) {
    console.error("Profile fetch error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth();

    const student = await db.student.findUnique({
      where: { userId: user.id },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid profile" }, { status: 400 });
    }

    // Onboarding submits only the goal and band. Omitted fields are not
    // edits; an explicit null or empty text clears an optional field.
    const input = body as Record<string, unknown>;
    if (input.forUserId !== undefined && input.forUserId !== user.id) {
      return NextResponse.json({ error: "The signed-in account changed" }, { status: 409 });
    }
    const editable = ["personalGoal", "phone", "nativeLanguage", "targetBand", "bio"] as const;
    const changes: Partial<Record<(typeof editable)[number], string | null>> = {};
    for (const field of editable) {
      if (!Object.prototype.hasOwnProperty.call(input, field)) continue;
      const value = input[field];
      if (value !== null && typeof value !== "string") {
        return NextResponse.json({ error: "Invalid profile field" }, { status: 400 });
      }
      changes[field] = value?.trim() || null;
    }

    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name && Object.keys(changes).length === 0) {
      return NextResponse.json({ error: "No editable fields" }, { status: 400 });
    }

    // Nested write: a profile edit and its display name succeed or fail together.
    await db.student.update({
      where: { id: student.id },
      data: {
        ...changes,
        ...(name ? { user: { update: { name } } } : {}),
      },
      select: { id: true },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
