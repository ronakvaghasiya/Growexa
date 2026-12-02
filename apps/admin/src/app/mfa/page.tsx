import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  PageShell,
} from "@growexa/ui";
import { adminMfaRequiredMessage } from "@growexa/auth";
import { MfaPanel, type MfaFactorSummary } from "@/components/mfa-panel";
import { createAdminSupabase } from "@/lib/supabase";

export default async function AdminMfaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/admin";
  const errorParam = typeof params.error === "string" ? params.error : null;
  const supabase = await createAdminSupabase();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  // `totp` is verified-only; incomplete enrollments live on `all`.
  const verified = factors?.totp?.[0];
  const unverified = factors?.all?.find(
    (f) => f.factor_type === "totp" && f.status === "unverified",
  );
  const selected = verified ?? unverified;

  const factor: MfaFactorSummary = selected
    ? {
        id: selected.id,
        status: selected.status === "verified" ? "verified" : "unverified",
      }
    : null;

  return (
    <PageShell>
      <Container className="py-16">
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <CardTitle>Multi-factor authentication</CardTitle>
            <CardDescription>{adminMfaRequiredMessage()}</CardDescription>
          </CardHeader>
          <CardContent>
            <MfaPanel factor={factor} next={next} errorParam={errorParam} />
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
