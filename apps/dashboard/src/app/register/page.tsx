import Link from "next/link";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Input,
  PageShell,
  Stack,
} from "@growexa/ui";
import { PASSWORD_POLICY_HINT } from "@growexa/auth";
import { registerAction, startGoogleOAuthAction } from "@/lib/auth-actions";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const errorParam = typeof params.error === "string" ? params.error : null;

  return (
    <PageShell>
      <Container className="py-16">
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <CardTitle>Create account</CardTitle>
            <CardDescription>Email verification required before workspace access.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={registerAction}>
              <Stack className="gap-3">
                {errorParam ? (
                  <p className="text-sm text-danger" role="alert">
                    {errorParam === "password_policy"
                      ? PASSWORD_POLICY_HINT
                      : errorParam === "signup_failed"
                        ? "Unable to create account with that email."
                        : errorParam === "google_oauth_pending"
                          ? "Google OAuth credentials are not provisioned yet."
                          : "Check your details and try again."}
                  </p>
                ) : null}
                <label className="text-sm font-medium" htmlFor="display_name">
                  Display name
                </label>
                <Input id="display_name" name="display_name" autoComplete="name" />
                <label className="text-sm font-medium" htmlFor="email">
                  Email
                </label>
                <Input id="email" name="email" type="email" autoComplete="email" required />
                <label className="text-sm font-medium" htmlFor="password">
                  Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                />
                <p className="text-xs text-ink-muted">{PASSWORD_POLICY_HINT}</p>
                <Button type="submit">Register</Button>
                <p className="text-sm text-ink-muted">
                  Already have an account?{" "}
                  <Link className="underline" href="/login">
                    Sign in
                  </Link>
                </p>
              </Stack>
            </form>
            <div className="mt-4 space-y-3">
              <p className="text-center text-xs text-ink-muted">or</p>
              <form action={startGoogleOAuthAction}>
                <input type="hidden" name="next" value="/onboarding" />
                <input type="hidden" name="error_return" value="/register" />
                <Button type="submit" variant="outline" className="w-full">
                  Continue with Google
                </Button>
              </form>
              <p className="text-xs text-ink-muted">
                Google sign-in uses the local Supabase provider when credentials are
                configured; otherwise you will see an honest unavailable message.
              </p>
            </div>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
