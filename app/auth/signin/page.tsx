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

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  // After a password change (/auth/signin?changed=1). Read here rather than with
  // useSearchParams, which would need a Suspense boundary on this static page.
  const [passwordChanged, setPasswordChanged] = useState(false);
  useEffect(() => {
    try {
      setPasswordChanged(new URLSearchParams(window.location.search).get("changed") === "1");
    } catch {}
  }, []);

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
        setError("Check your email / username and password. If email confirmation is enabled, confirm your email first.");
      } else {
        // Route to the correct area based on the user's role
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
    } catch (error) {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen premium-gradient flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="flex justify-center mb-4">
            <Logo size={72} showText={false} />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2">
            Averna Learning Centre
          </h1>
          <p className="text-averna-neon">Welcome back! Sign in to continue.</p>
        </div>

        {/* Sign In Card */}
        <Card className="glass border-averna-primary/30 animate-fade-in">
          <CardHeader>
            <CardTitle as="h2" className="text-2xl text-center">Sign In</CardTitle>
            <CardDescription className="text-center">
              Enter your credentials to access your account
            </CardDescription>
          </CardHeader>

          <div className="flex flex-wrap gap-x-4 gap-y-2 px-6 pb-2 text-sm">
            <Link href="/auth/forgot-password" className="inline-flex min-h-11 items-center text-averna-cyan underline">Forgot password?</Link>
            <Link href="/auth/verify-email" className="inline-flex min-h-11 items-center text-averna-cyan underline">Confirm email / resend link</Link>
          </div>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {passwordChanged && !error && (
                <div role="status" className="bg-averna-neon/10 border border-averna-neon/40 text-averna-neon px-4 py-3 rounded-lg flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="text-sm">Your password was changed. Sign in with the new password.</span>
                </div>
              )}

              {error && (
                <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email or username</Label>
                <Input
                  id="email"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@gmail.com or @username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  className="bg-background/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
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
                  <p className="text-[10px] text-gray-400 mt-2">
                    Shown only when NODE_ENV !== &quot;production&quot;.
                  </p>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex flex-col space-y-4">
              <Button
                type="submit"
                className="w-full neon-button bg-averna-primary hover:bg-averna-light"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>

              <div className="text-center text-sm text-gray-400">
                Don&apos;t have an account?{" "}
                <Link
                  href="/auth/signup"
                  className="text-averna-neon hover:underline"
                >
                  Sign up
                </Link>
              </div>

              <div className="text-center">
                <Link
                  href="/"
                  className="text-sm text-gray-400 hover:text-averna-neon"
                >
                  ← Back to home
                </Link>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>
    </main>
  );
}
