import type { Metadata } from "next";
import publicTheme from "@/components/landing/public-theme.module.css";

// Sign-in, sign-up and the other account pages stay out of search results.
// (Not disallowed in robots.txt on purpose: crawlers must fetch the page to see this.)
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className={publicTheme.page + " min-h-screen"}>{children}</div>;
}
