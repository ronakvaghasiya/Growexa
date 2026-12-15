import Link from "next/link";
import {
  BrandMark,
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
import { loginAction, startGoogleOAuthAction } from "@/lib/auth-actions";
import { safeRedirectPath } from "@growexa/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeRedirectPath(typeof params.next === "string" ? params.next : "/app");
  const errorParam = typeof params.error === "string" ? params.error : null;
  const reset = params.reset === "1";

  return (
    <PageShell>
      <Container className="py-16">
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <div className="mb-3 flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-lg font-semibold tracking-tight text-ink">Growexa</span>
            </div>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>Customer dashboard — CRM, automation, and growth tools</CardDescription>
          </CardHeader>
          <CardContent>
            <Stack className="gap-4">
              {reset ? (
                <p className="text-sm text-ink-muted" role="status">
                  Password updated. Sign in with your new password.
                </p>
              ) : null}
              {errorParam ? (
                <p className="text-sm text-danger" role="alert">
                  {errorParam === "auth_callback_denied"
                    ? "Sign-in was cancelled or denied."
                    : errorParam === "supabase_unconfigured"
                      ? "Supabase is not configured yet."
                      : errorParam === "google_oauth_pending"
                        ? "Google OAuth credentials are not provisioned yet."
                        : errorParam === "invalid_credentials"
                          ? "Invalid email or password."
                          : "Unable to sign in."}
                </p>
              ) : null}
              <form action={loginAction} className="flex flex-col gap-3">
                <input type="hidden" name="next" value={next} />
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
                  autoComplete="current-password"
                  required
                />
                <Button type="submit">Sign in</Button>
              </form>
              <form action={startGoogleOAuthAction}>
                <input type="hidden" name="next" value={next} />
                <input type="hidden" name="error_return" value="/login" />
                <Button type="submit" variant="outline" className="w-full">
                  Continue with Google
                </Button>
              </form>
              <p className="text-sm text-ink-muted">
                <Link className="underline" href="/forgot-password">
                  Forgot password?
                </Link>
                {" · "}
                <Link className="underline" href="/register">
                  Create account
                </Link>
              </p>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
