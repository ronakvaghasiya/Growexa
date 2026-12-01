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
import { registerAction } from "@/lib/auth-actions";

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
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
