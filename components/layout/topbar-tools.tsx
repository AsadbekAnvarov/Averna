"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Id of the slot in the app top bar where a page can put its own small tools. */
export const TOPBAR_TOOLS_ID = "app-topbar-tools";

/**
 * Puts a page's small tools (e.g. the dashboard's Customize and Live) into the
 * single app top bar, so there is one header row instead of two. Renders
 * nothing until the slot exists (first paint, or a role without the bar).
 */
export function TopbarTools({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setSlot(document.getElementById(TOPBAR_TOOLS_ID));
  }, []);
  return slot ? createPortal(children, slot) : null;
}
