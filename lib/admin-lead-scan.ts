import type { Prisma } from "@prisma/client";

export const leadPageSize = 20;
export const newestLeadOrder: Prisma.FinanceLeadOrderByWithRelationInput[] = [
  { createdAt: "desc" }, { id: "desc" },
];
const batchSize = 128;

/** Old workflow markers require decoding server-side. Seek in stable batches;
 * never stop after the first N rows or send the scan results to the browser. */
export async function* leadBatches<T extends { id: string; createdAt: Date }>(
  read: (seek: Prisma.FinanceLeadWhereInput, take: number) => PromiseLike<T[]>,
) {
  let after: T | undefined;
  for (;;) {
    const seek = after ? {
      OR: [
        { createdAt: { lt: after.createdAt } },
        { createdAt: after.createdAt, id: { lt: after.id } },
      ],
    } : {};
    const rows = await read(seek, batchSize);
    yield rows;
    if (rows.length < batchSize) return;
    after = rows[rows.length - 1];
  }
}
