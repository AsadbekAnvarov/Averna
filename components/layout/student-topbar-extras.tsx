import { cookies } from "next/headers";
import { auth, signOut } from "@/lib/auth";
import { db } from "@/lib/db";
import { avatarSrc } from "@/lib/avatars";
import { NotificationBell } from "@/components/notification-bell";
import { TashkentClock } from "@/components/tashkent-clock";
import { UserAvatarDropdown } from "@/components/user-avatar-dropdown";

/** Auth.js session cookies (plain and __Secure- prefixed, current and legacy names). */
const SESSION_COOKIE = /^(__Secure-)?(authjs|next-auth)\.session-token(\.\d+)?$/;

/**
 * Right-hand end of the student top bar (rendered once by the root layout and
 * shown by AppShell): the Fergana clock, notifications and the avatar menu,
 * plus the hidden sign-out form the menu submits. Teachers and admins keep
 * their own portal headers, so this renders nothing for them.
 */
export async function StudentTopbarExtras() {
  // Anonymous visitors (and static generation) have no session cookie: skip the auth work.
  const jar = await cookies();
  if (!jar.getAll().some((c) => SESSION_COOKIE.test(c.name))) return null;
  const session = await auth().catch(() => null);
  if (!session?.user || session.user.role !== "STUDENT") return null;

  // A fresh row, so a new avatar shows at once (the session copy can be stale).
  const user = await db.user
    .findUnique({ where: { id: session.user.id }, select: { name: true, email: true, image: true } })
    .catch(() => null);

  return (
    <>
      <TashkentClock />
      <NotificationBell />
      <UserAvatarDropdown
        user={{
          name: user?.name ?? session.user.name ?? null,
          email: user?.email ?? session.user.email ?? "",
          image: avatarSrc(user?.image ?? session.user.image),
        }}
        role="STUDENT"
      />
      <form
        id="signout-form"
        className="hidden"
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      />
    </>
  );
}
