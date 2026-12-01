import Link from "next/link";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  PageShell,
  Stack,
} from "@growexa/ui";
import { resendVerificationAction } from "@/lib/auth-actions";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const sent = params.sent === "1";
  const errorParam = typeof params.error === "string" ? params.error : null;

  return (
    <PageShell>
      <Container className="py-16">
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <CardTitle>Verify your email</CardTitle>
            <CardDescription>
              Gated features stay locked until your email is confirmed. Expired links can be resent
              (rate limited).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Stack className="gap-3">
              {sent ? (
                <p className="text-sm text-ink-muted" role="status">
                  Verification email sent.
                </p>
              ) : null}
              {errorParam ? (
                <p className="text-sm text-danger" role="alert">
                  {errorParam === "rate_limited"
                    ? "Please wait before requesting another email."
                    : "Unable to resend verification right now."}
                </p>
              ) : null}
              <form action={resendVerificationAction}>
                <Button type="submit" variant="secondary">
                  Resend verification email
                </Button>
              </form>
              <Link className="text-sm underline" href="/login">
                Back to sign in
              </Link>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
