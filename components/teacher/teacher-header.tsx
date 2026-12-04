import { auth, signOut } from "@/lib/auth";
import { db } from "@/lib/db";
import { NotificationBell } from "@/components/notification-bell";
import { TashkentClock } from "@/components/tashkent-clock";
import { UserAvatarDropdown } from "@/components/user-avatar-dropdown";

interface TeacherHeaderProps {
  user: {
    name: string | null;
    email: string;
    image?: string | null;
  };
  title?: string;
}

/**
 * Compact 1-row Teacher utility header (no duplicate desktop logo — the brand
 * already lives in the left sidebar and mobile top bar).
 */
export async function TeacherHeader({ user, title }: TeacherHeaderProps) {
  let image = user.image ?? null;
  if (user.image === undefined) {
    const session = await auth();
    if (session?.user?.id) {
      const u = await db.user.findUnique({ where: { id: session.user.id }, select: { image: true } });
      image = u?.image ?? image;
    }
  }

  return (
    <header className="flex h-12 sm:h-14 items-center justify-end lg:justify-between gap-2 mb-2 sm:mb-3 animate-fade-in">
      <div className="hidden lg:flex items-center min-w-0">
        {title && <span className="text-lg font-semibold tracking-tight text-white truncate">{title}</span>}
      </div>

      <div className="flex items-center gap-2">
        <TashkentClock />
        <NotificationBell />
        <UserAvatarDropdown user={{ name: user.name, email: user.email, image }} role="TEACHER" />
      </div>

      <form
        id="signout-form"
        className="hidden"
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      />
    </header>
  );
}
