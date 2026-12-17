"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useTheme } from "@/components/theme/theme-provider";
import { initialsOf } from "@/lib/utils";
import { avatarSrc } from "@/lib/avatars";
import { wipeOfflineData } from "@/lib/offline/store";
import {
  User, Settings, Sun, Moon, LogOut, ChevronDown,
  Shield, GraduationCap, KeyRound,
} from "lucide-react";

interface Props {
  user: { name: string | null; email: string; image?: string | null };
  role: "STUDENT" | "TEACHER" | "ADMIN";
}

/**
 * User avatar with dropdown menu. Shows user photo or initials, and on click
 * opens a compact menu: Profile, Settings, Avatar, Change password (staff),
 * Theme toggle, Sign out. Works for all roles — the links adapt accordingly;
 * the admin's menu is in Uzbek (the admin panel's language).
 */

const LABELS = {
  en: { profile: "My Profile", settings: "Settings", password: "Change Password", light: "Light Mode", dark: "Dark Mode", signOut: "Sign Out" },
  uz: { profile: "Mening profilim", settings: "Sozlamalar", password: "Parolni oʻzgartirish", light: "Yorugʻ rejim", dark: "Qorongʻi rejim", signOut: "Chiqish" },
} as const;
export function UserAvatarDropdown({ user: rawUser, role }: Props) {
  const user = { ...rawUser, image: avatarSrc(rawUser.image) };
  const router = useRouter();
  const { mode, toggleMode } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const profileHref =
    role === "ADMIN" ? "/admin/profile" :
    role === "TEACHER" ? "/teacher/profile" :
    "/profile";

  const initials = initialsOf(user.name);
  const L = LABELS[role === "ADMIN" ? "uz" : "en"];

  const roleBadge =
    role === "ADMIN" ? { icon: Shield, label: "Admin", cls: "bg-averna-purple/20 text-averna-purple" } :
    role === "TEACHER" ? { icon: GraduationCap, label: "Teacher", cls: "bg-averna-cyan/20 text-averna-cyan" } :
    null;

  const handleSignOut = () => {
    setOpen(false);
    const form = document.getElementById("signout-form") as HTMLFormElement | null;
    // Offline packs and waiting grades leave the device with the account (idea 7).
    // The portal header renders the server-action form; without it, sign out on the client.
    void wipeOfflineData().finally(() => (form ? form.requestSubmit() : void signOut({ callbackUrl: "/" })));
  };

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 p-1.5 rounded-full hover:bg-white/5 transition-colors"
        aria-label="User menu"
      >
        <div className="h-9 w-9 rounded-full overflow-hidden border-2 border-averna-neon/40 flex items-center justify-center bg-averna-dark shrink-0">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.image} alt={user.name ?? "Avatar"} className="h-full w-full object-cover" />
          ) : (
            <span className="text-sm font-bold text-averna-neon">{initials}</span>
          )}
        </div>
        <div className="hidden md:block text-left min-w-0">
          <p className="text-sm font-medium text-white truncate max-w-[130px]">{user.name}</p>
        </div>
        <ChevronDown className={`h-4 w-4 text-gray-400 hidden md:block transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-white/10 bg-surface-raised shadow-2xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-150">
          {/* User info */}
          <div className="px-4 py-3 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full overflow-hidden border-2 border-averna-neon/40 flex items-center justify-center bg-averna-dark shrink-0">
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.image} alt={user.name ?? "Avatar"} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-base font-bold text-averna-neon">{initials}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                <p className="break-all text-xs text-gray-400" title={user.email}>{user.email}</p>
              </div>
            </div>
            {roleBadge && (
              <span className={`inline-flex items-center gap-1 mt-2 text-[10px] px-2 py-0.5 rounded-full font-semibold ${roleBadge.cls}`}>
                <roleBadge.icon className="h-3 w-3" /> {roleBadge.label}
              </span>
            )}
          </div>

          {/* Menu items */}
          <div className="py-1.5">
            <DropItem icon={User} label={L.profile} onClick={() => { setOpen(false); router.push(profileHref); }} />
            <DropItem icon={Settings} label={L.settings} onClick={() => { setOpen(false); router.push("/settings"); }} />
            {role !== "STUDENT" && (
              <DropItem icon={KeyRound} label={L.password} onClick={() => { setOpen(false); router.push(`${profileHref}#password`); }} />
            )}
            <div className="border-t border-white/10 my-1.5 mx-3" />
            <button
              onClick={toggleMode}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-200 hover:bg-white/5 transition-colors"
            >
              {mode === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-averna-purple" />}
              <span>{mode === "dark" ? L.light : L.dark}</span>
              <span className="ml-auto text-[10px] text-gray-500 border border-white/10 rounded px-1.5 py-0.5">
                {mode === "dark" ? "☀️" : "🌙"}
              </span>
            </button>
            <div className="border-t border-white/10 my-1.5 mx-3" />
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-400/10 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>{L.signOut}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function DropItem({ icon: Icon, label, onClick }: { icon: any; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-200 hover:bg-white/5 transition-colors"
    >
      <Icon className="h-4 w-4 text-gray-400" />
      <span>{label}</span>
    </button>
  );
}
