"use client";

import { useEffect, useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Logo } from "@/components/logo";
import { PasswordInput } from "@/components/ui/password-input";
import { LANDING_LANGS, type LandingLang } from "@/lib/landing-lang";
import { AUTH_COPY, readClientLang, writeClientLang } from "@/lib/public-copy";

export default function SignInPage() {
  const router = useRouter();
  const [lang, setLang] = useState<LandingLang>("en");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);

  useEffect(() => {
    setLang(readClientLang("en"));
    try {
      setPasswordChanged(new URLSearchParams(window.location.search).get("changed") === "1");
    } catch {}
  }, []);

  const chooseLang = (next: LandingLang) => {
    setLang(next);
    writeClientLang(next);
  };

  const t = AUTH_COPY[lang];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError(t.invalidCreds);
      } else {
        const session = await getSession();
        const role = session?.user?.role;
        if (role === "ADMIN") {
          router.push("/admin/dashboard");
        } else if (role === "TEACHER") {
          router.push("/teacher/dashboard");
        } else {
          router.push("/dashboard");
        }
        router.refresh();
      }
    } catch {
      setError(t.genericError);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen premium-gradient flex flex-col items-center justify-center px-4 py-6">
      <div className="w-full max-w-md">
        {/* Compact top language switcher */}
        <div className="mb-4 flex justify-end">
          <div role="group" aria-label="Language" className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] p-1">
            {LANDING_LANGS.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lang === l}
                onClick={() => chooseLang(l)}
                className={`min-h-8 rounded-full px-2.5 text-xs font-semibold uppercase transition-colors ${
                  lang === l ? "bg-averna-primary text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Unified Averna branding */}
        <div className="text-center mb-6 animate-fade-in">
          <div className="flex justify-center mb-3">
            <Logo size={64} showText={false} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1.5">Averna</h1>
          <p className="text-sm text-averna-neon">{t.signInSubtitle}</p>
        </div>

        {/* Sign In Card */}
        <Card className="glass border-white/10 animate-fade-in">
          <CardHeader className="pb-4">
            <CardTitle as="h2" className="text-xl sm:text-2xl text-center">
              {t.signInTitle}
            </CardTitle>
            <CardDescription className="text-center">{t.signInDesc}</CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {passwordChanged && !error && (
                <div role="status" className="bg-averna-neon/10 border border-averna-neon/40 text-averna-neon px-4 py-3 rounded-lg flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="text-sm">{t.passwordChanged}</span>
                </div>
              )}

              {error && (
                <div className="bg-red-500/10 border border-red-500/60 text-red-300 px-4 py-3 rounded-lg flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">{t.emailOrUser}</Label>
                <Input
                  id="email"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={t.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  className="bg-background/50"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="password">{t.password}</Label>
                  <Link href="/auth/forgot-password" className="text-xs font-medium text-averna-neon hover:underline">
                    {t.forgotPassword}
                  </Link>
                </div>
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="bg-background/50"
                />
              </div>

              {process.env.NODE_ENV !== "production" && (
                <div className="bg-averna-primary/20 border border-averna-neon/30 rounded-lg p-3 text-sm">
                  <p className="font-semibold text-averna-neon mb-1">Dev demo accounts:</p>
                  <ul className="text-gray-300 space-y-1 text-xs">
                    <li>Student: student1@averna.com / student123</li>
                    <li>Teacher: teacher@averna.com / teacher123</li>
                    <li>Admin: admin@averna.com / admin123</li>
                  </ul>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex flex-col space-y-3.5">
              <Button
                type="submit"
                className="w-full min-h-11 bg-averna-primary hover:bg-averna-light text-white font-semibold"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t.signingIn}
                  </>
                ) : (
                  t.signInBtn
                )}
              </Button>

              <div className="text-center text-sm text-gray-400">
                {t.noAccount}{" "}
                <Link href="/auth/signup" className="text-averna-neon hover:underline font-medium">
                  {t.signUpLink}
                </Link>
              </div>

              <div className="flex flex-col items-center gap-1.5 pt-1 border-t border-white/[0.06] w-full text-xs text-gray-400">
                <Link href="/auth/verify-email" className="hover:text-averna-neon transition-colors">
                  {t.confirmEmailLink}
                </Link>
                <Link href="/" className="hover:text-white transition-colors">
                  {t.backHome}
                </Link>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>
    </main>
  );
}
