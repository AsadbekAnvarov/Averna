export function classifyRosterAssignment(
  current: { groupId: string | null; level: string | null },
  next: { groupId: string | null; level: string | null },
): "transfer" | "enroll" | "level" | "unchanged" {
  if (current.groupId !== null && current.groupId !== next.groupId) return "transfer";
  if (current.groupId === null && next.groupId !== null) return "enroll";
  return current.level === next.level ? "unchanged" : "level";
}
