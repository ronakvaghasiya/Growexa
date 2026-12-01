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
import { updatePasswordAction } from "@/lib/auth-actions";

export default async function ResetPasswordPage({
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
            <CardTitle>Choose a new password</CardTitle>
            <CardDescription>Open this page from a valid reset link.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={updatePasswordAction}>
              <Stack className="gap-3">
                {errorParam ? (
                  <p className="text-sm text-danger" role="alert">
                    {errorParam === "password_policy"
                      ? PASSWORD_POLICY_HINT
                      : errorParam === "expired"
                        ? "This reset link is invalid or expired. Request a new one."
                        : errorParam === "supabase_unconfigured"
                          ? "Supabase is not configured yet."
                          : "Unable to update password."}
                  </p>
                ) : null}
                <label className="text-sm font-medium" htmlFor="password">
                  New password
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
                <Button type="submit">Update password</Button>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
