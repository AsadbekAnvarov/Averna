import { signOut } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { NotificationBell } from "@/components/notification-bell";
import { TashkentClock } from "@/components/tashkent-clock";
import { UserAvatarDropdown } from "@/components/user-avatar-dropdown";
import { BookOpen } from "lucide-react";
import theme from "@/components/dashboard/student-theme.module.css";

interface DashboardHeaderProps {
  user: {
    name: string | null;
    email: string;
    image: string | null;
  };
  /** Small page tools (Customize, live refresh…) — left on phones, right on desktop. */
  tools?: React.ReactNode;
}

/**
 * Student dashboard header: logo, page tools, clock, notifications and the
 * avatar menu. The caller (app/dashboard/layout.tsx) passes a fresh user row,
 * read from the DB in this same request, so the avatar is used as-is with no
 * second lookup.
 */
export function DashboardHeader({ user, tools }: DashboardHeaderProps) {
  return (
    <header className={`${theme.masthead} mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl px-3 py-3.5 sm:mb-4 sm:px-5 sm:py-4`}>
      <div className="flex min-w-0 items-center gap-3">
        {/* The mobile shell supplies the logo, so keep only the page label here. */}
        <div className="hidden lg:block"><Logo href="/dashboard" size={36} showText={false} /></div>
        <div className={`${theme.emblem} inline-grid h-9 w-9 shrink-0 place-items-center rounded-xl lg:hidden`} aria-hidden>
          <BookOpen className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className={`${theme.eyebrow} text-[10px] font-semibold uppercase tracking-[0.14em]`}>Student workspace</p>
          <h1 id="student-dashboard-title" className="text-lg font-semibold leading-tight tracking-tight sm:text-2xl">
            Study dashboard
          </h1>
        </div>
      </div>

      <div className="flex min-w-0 basis-full flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:basis-auto sm:justify-end">
        {tools && <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">{tools}</div>}
        <div className="ml-auto flex items-center gap-2">
          <TashkentClock />
          <NotificationBell />
          <UserAvatarDropdown user={{ name: user.name, email: user.email, image: user.image }} role="STUDENT" />
        </div>
      </div>

      {/* Hidden sign-out form for the dropdown */}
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
