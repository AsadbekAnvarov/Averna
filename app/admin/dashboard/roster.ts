import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";

const params = z.object({
  pendingOnly: z.boolean(),
  q: z.string().trim().max(120),
  sort: z.enum(["name", "level", "group", "status"]),
  page: z.number().int().min(1).max(100_000),
}).strict();
export type RosterRequest = z.infer<typeof params>;

const pageSize = 20;

/** Server-only, called after an ADMIN gate. Keep search text out of the URL. */
export async function readRoster(request: RosterRequest) {
  const { pendingOnly, q, sort, page } = params.parse(request);
  const where: Prisma.StudentWhereInput = pendingOnly ? { groupId: null } : {};
  if (q) {
    // Prisma's PostgreSQL contains filter uses ILIKE. Search % and _ literally.
    const contains = (s: string) => ({
      contains: s.replace(/[\\%_]/g, "\\$&"),
      mode: "insensitive" as const,
    });
    where.user = { OR: [
      { name: contains(q) },
      { email: contains(q) },
      { username: contains(q.replace(/^@/, "")) },
    ] };
  }

  const orderBy: Prisma.StudentOrderByWithRelationInput[] = [];
  if (sort === "level") orderBy.push({ level: { sort: "asc", nulls: "last" } });
  if (sort === "group") orderBy.push({ group: { name: "asc" } });
  if (sort === "status") orderBy.push({ blacklisted: "asc" });
  orderBy.push({ user: { name: { sort: "asc", nulls: "last" } } }, { user: { email: "asc" } }, { id: "asc" });

  const [total, rows] = await Promise.all([
    db.student.count({ where }),
    db.student.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true, level: true, groupId: true, blacklisted: true,
        user: { select: { name: true, email: true, username: true } },
      },
    }),
  ]);
  return {
    total, page, pageSize,
    students: rows.map(({ user, ...row }) => ({ ...row, ...user })),
  };
}

export type RosterPage = Awaited<ReturnType<typeof readRoster>>;
