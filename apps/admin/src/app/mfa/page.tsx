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
import { adminMfaRequiredMessage } from "@growexa/auth";
import { enrollMfaAction, verifyMfaAction } from "@/lib/auth-actions";
import { createAdminSupabase } from "@/lib/supabase";

export default async function AdminMfaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/privileged";
  const errorParam = typeof params.error === "string" ? params.error : null;
  const supabase = await createAdminSupabase();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const totp = factors?.totp?.find((f) => f.status === "verified") ?? factors?.totp?.[0];

  return (
    <PageShell>
      <Container className="py-16">
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <CardTitle>Multi-factor authentication</CardTitle>
            <CardDescription>{adminMfaRequiredMessage()}</CardDescription>
          </CardHeader>
          <CardContent>
            <Stack className="gap-4">
              {errorParam ? (
                <p className="text-sm text-danger" role="alert">
                  {errorParam === "invalid_code"
                    ? "Invalid MFA code. Recovery does not bypass authorization."
                    : "MFA step failed. Try again."}
                </p>
              ) : null}
              <p className="text-sm text-ink-muted">
                Privileged admin actions require AAL2. Operator recovery must re-verify MFA — recovery
                alone does not authorize /privileged.
              </p>

              {totp ? (
                <form action={verifyMfaAction}>
                  <Stack className="gap-3">
                    <input type="hidden" name="factor_id" value={totp.id} />
                    <input type="hidden" name="next" value={next} />
                    <label className="text-sm font-medium" htmlFor="code">
                      Authentication code
                    </label>
                    <Input
                      id="code"
                      name="code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                    />
                    <Button type="submit">Verify and continue</Button>
                  </Stack>
                </form>
              ) : (
                <Stack className="gap-3">
                  <p className="text-sm text-ink-muted">No TOTP factor enrolled yet.</p>
                  <form action={enrollMfaAction}>
                    <Button type="submit" variant="secondary">
                      Start TOTP enrollment
                    </Button>
                  </form>
                  <p className="text-xs text-ink-muted">
                    After enrollment, reload this page and enter the authenticator code.
                  </p>
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
