"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { isProtectedPath } from "@/lib/route-access";

const CommandPalette = dynamic(
  () => import("@/components/command-palette").then((module) => module.CommandPalette),
  { ssr: false },
);
const LiveNotifications = dynamic(
  () => import("@/components/live-notifications").then((module) => module.LiveNotifications),
  { ssr: false },
);

/** Keep authenticated tools out of public landing and sign-in routes. */
export function PortalEnhancements() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const userId = session?.user?.id;
  if (status !== "authenticated" || !userId || !pathname || !isProtectedPath(pathname)) return null;

  return (
    <>
      <CommandPalette key={`commands:${userId}`} />
      <LiveNotifications key={`notifications:${userId}`} />
    </>
  );
}
