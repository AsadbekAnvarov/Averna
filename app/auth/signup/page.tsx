"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, CheckCircle, Loader2, XCircle } from "lucide-react";
import { Logo } from "@/components/logo";
import { USERNAME_MAX, USERNAME_TEXT, normalizeUsername } from "@/lib/account/username-rules";
import { useUsernameCheck } from "@/components/account/use-username-check";
import { LANDING_LANGS, type LandingLang } from "@/lib/landing-lang";
import { AUTH_COPY, readClientLang, writeClientLang } from "@/lib/public-copy";

const personalGoals = [
  "IELTS 7.5+",
  "Study Abroad",
  "Work Opportunities",
  "Immigration",
  "Personal Development",
];

export default function SignUpPage() {
  const router = useRouter();
  const [lang, setLang] = useState<LandingLang>("en");
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    personalGoal: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const usernameStatus = useUsernameCheck(formData.username);
  const U = USERNAME_TEXT.en;

  useEffect(() => {
    setLang(readClientLang("en"));
  }, []);

  const chooseLang = (next: LandingLang) => {
    setLang(next);
    writeClientLang(next);
  };

  const t = AUTH_COPY[lang];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!normalizeUsername(formData.username)) {
      setError(U.missing);
      return;
    }
    if (usernameStatus.state === "unavailable") {
      setError(U[usernameStatus.code]);
      return;
    }

    if (formData.password.length < 8) {
      setError(t.passwordMinError);
      return;
    }

    if (!formData.personalGoal) {
      setError(t.goalRequiredError);
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, username: normalizeUsername(formData.username) }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create account");
      }

      setSuccess(true);

      setTimeout(() => {
        router.push(data.verificationRequired ? "/auth/verify-email" : "/auth/signin");
      }, 2000);
    } catch (err: any) {
      setError(err?.message || t.genericError);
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

        {/* Unified Averna Logo */}
        <div className="text-center mb-5 animate-fade-in">
          <div className="flex justify-center mb-2.5">
            <Logo size={56} showText={false} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1">Averna</h1>
          <p className="text-sm text-averna-neon">{t.signUpSubtitle}</p>
        </div>

        {/* Sign Up Card — compact without redundant Confirm Password */}
        <Card className="glass border-white/10 animate-fade-in">
          <CardHeader className="pb-3">
            <CardTitle as="h2" className="text-xl sm:text-2xl text-center">
              {t.signUpTitle}
            </CardTitle>
            <CardDescription className="text-center">{t.signUpDesc}</CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-3.5">
              {error && (
                <div className="bg-red-500/10 border border-red-500/60 text-red-300 px-4 py-3 rounded-lg flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              {success && (
                <div className="bg-averna-neon/10 border border-averna-neon/40 text-averna-neon px-4 py-3 rounded-lg flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 shrink-0" />
                  <span className="text-sm">{t.createdSuccess}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="name">{t.fullName}</Label>
                <Input
                  id="name"
                  type="text"
                  autoComplete="name"
                  placeholder={t.namePlaceholder}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  disabled={isLoading}
                  className="bg-background/50"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="username">{t.username}</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">@</span>
                  <Input
                    id="username"
                    type="text"
                    placeholder="aziza_k"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    required
                    maxLength={USERNAME_MAX + 1}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={isLoading}
                    aria-describedby="username-status"
                    className="bg-background/50 pl-7"
                  />
                </div>
                <p id="username-status" aria-live="polite" className="min-h-[1rem] text-xs">
                  {usernameStatus.state === "checking" ? (
                    <span className="inline-flex items-center gap-1 text-gray-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> {U.checking}
                    </span>
                  ) : usernameStatus.state === "available" ? (
                    <span className="inline-flex items-center gap-1 text-averna-neon">
                      <CheckCircle className="h-3.5 w-3.5" /> @{usernameStatus.username} — {U.available}
                    </span>
                  ) : usernameStatus.state === "unavailable" ? (
                    <span className="inline-flex items-center gap-1 text-red-400">
                      <XCircle className="h-3.5 w-3.5" /> {U[usernameStatus.code]}
                    </span>
                  ) : usernameStatus.state === "unverified" ? (
                    <span className="text-gray-400">{U.unverified}</span>
                  ) : (
                    <span className="text-gray-400">{t.usernameHint}</span>
                  )}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">{t.email}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@gmail.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  disabled={isLoading}
                  className="bg-background/50"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">{t.password}</Label>
                <PasswordInput
                  id="password"
                  autoComplete="new-password"
                  placeholder={t.passwordPlaceholder}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  disabled={isLoading}
                  className="bg-background/50"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal">{t.goalLabel}</Label>
                <Select
                  value={formData.personalGoal}
                  onValueChange={(value) => setFormData({ ...formData, personalGoal: value })}
                  disabled={isLoading}
                >
                  <SelectTrigger className="bg-background/50">
                    <SelectValue placeholder={t.goalPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {personalGoals.map((goal) => (
                      <SelectItem key={goal} value={goal}>
                        {goal}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-400">{t.goalHint}</p>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col space-y-3">
              <Button
                type="submit"
                className="w-full min-h-11 bg-averna-primary hover:bg-averna-light text-white font-semibold"
                disabled={isLoading || success}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t.creatingBtn}
                  </>
                ) : (
                  t.createBtn
                )}
              </Button>

              <div className="text-center text-sm text-gray-400">
                {t.haveAccount}{" "}
                <Link href="/auth/signin" className="text-averna-neon hover:underline font-medium">
                  {t.signInLink}
                </Link>
              </div>

              <div className="text-center">
                <Link href="/" className="text-xs text-gray-400 hover:text-white transition-colors">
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
