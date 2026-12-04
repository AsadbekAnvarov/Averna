"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/theme-provider";
/**
 * Exam Light / Dark switch in the test header: a labelled pill on wider screens
 * ("Light" / "Dark" — the theme it switches TO), an icon button on phones.
 */
export function ExamThemeToggle() {
  const { mode, toggleMode } = useTheme();
  const next = mode === "dark" ? "Light" : "Dark";
  return (
    <button
      type="button"
      onClick={toggleMode}
      aria-label={mode === "dark" ? "Switch exam to light theme" : "Switch exam to dark theme"}
      title={`${next} theme`}
      className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/15 px-2 text-sm font-medium text-gray-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-averna-neon md:h-9 md:px-3"
    >
      <span aria-hidden>{mode === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</span>
      <span className="hidden md:inline" aria-hidden>
        {next}
      </span>
    </button>
  );
}
export const HIGHLIGHT_COLORS=[{id:"yellow",label:"Yellow",fill:"rgba(234,179,8,.3)"},{id:"blue",label:"Blue",fill:"rgba(96,165,250,.3)"},{id:"green",label:"Green",fill:"rgba(74,222,128,.3)"},{id:"pink",label:"Pink",fill:"rgba(244,114,182,.3)"}] as const;
export type HighlightColor=typeof HIGHLIGHT_COLORS[number]["id"];
