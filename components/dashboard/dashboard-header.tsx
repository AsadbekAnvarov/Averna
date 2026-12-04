import { signOut } from "@/lib/auth";
import { NotificationBell } from "@/components/notification-bell";
import { TashkentClock } from "@/components/tashkent-clock";
import { UserAvatarDropdown } from "@/components/user-avatar-dropdown";

interface DashboardHeaderProps {
  user: {
    name: string | null;
    email: string;
    image: string | null;
  };
  /** Optional concise page title shown on the left on desktop (no duplicate logo). */
  title?: string;
  /** Compact page tools (Customize, live refresh…). */
  tools?: React.ReactNode;
}

/**
 * Compact 1-row student dashboard utility header.
 * The Averna brand already lives in the left sidebar (desktop) and top bar (mobile),
 * so this row stays calm, slim and focused on utility controls.
 */
export function DashboardHeader({ user, title = "Today", tools }: DashboardHeaderProps) {
  return (
    <header className="flex h-12 sm:h-14 items-center gap-2 sm:gap-3 mb-2 sm:mb-3 animate-fade-in">
      <div className="hidden lg:flex items-center gap-2 min-w-0">
        <span className="text-lg font-semibold tracking-tight text-white truncate">{title}</span>
      </div>

      {tools && <div className="flex min-w-0 items-center gap-2.5 sm:gap-3 lg:ml-auto">{tools}</div>}

      <div className="ml-auto lg:ml-0 flex items-center gap-1.5 sm:gap-2">
        <TashkentClock />
        <NotificationBell />
        <UserAvatarDropdown user={{ name: user.name, email: user.email, image: user.image }} role="STUDENT" />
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
