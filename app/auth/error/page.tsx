import Link from "next/link";
import publicTheme from "@/components/landing/public-theme.module.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";

export default async function AuthErrorPage(
  props: {
    searchParams: Promise<{ error?: string }>;
  }
) {
  const searchParams = (await props.searchParams) ?? {};
  const error = searchParams.error;

  const errorMessages: { [key: string]: string } = {
    Configuration: "There is a problem with the server configuration.",
    AccessDenied: "You do not have permission to access this resource.",
    Verification: "The verification token has expired or has already been used.",
    Default: "An error occurred during authentication.",
  };

  const errorMessage = error ? errorMessages[error] || errorMessages.Default : errorMessages.Default;

  return (
    <main lang="en" className="min-h-screen flex items-center justify-center px-4 py-6">
      <Card className="glass border-red-500/30 max-w-md w-full animate-fade-in">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20">
            <AlertTriangle className="h-6 w-6 text-red-500" />
          </div>
          <CardTitle as="h1" className="text-2xl text-red-500">Authentication Error</CardTitle>
          <CardDescription>{errorMessage}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-center text-sm text-gray-400">
            Please try signing in again. If the problem persists, contact support.
          </p>
          <Button asChild className={publicTheme.primary + " min-h-11 w-full"}>
            <Link href="/auth/signin">Back to Sign In</Link>
          </Button>
          <Button asChild variant="outline" className={publicTheme.secondary + " min-h-11 w-full"}>
            <Link href="/">Go to Home</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
