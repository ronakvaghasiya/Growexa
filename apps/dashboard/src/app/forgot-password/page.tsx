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
import { requestPasswordResetAction } from "@/lib/auth-actions";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const sent = params.sent === "1";

  return (
    <PageShell>
      <Container className="py-16">
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <CardTitle>Reset password</CardTitle>
            <CardDescription>
              We always show the same confirmation message to prevent account enumeration.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={requestPasswordResetAction}>
              <Stack className="gap-3">
                {sent ? (
                  <p className="text-sm text-ink-muted" role="status">
                    If that email exists, a reset link has been sent.
                  </p>
                ) : null}
                <label className="text-sm font-medium" htmlFor="email">
                  Email
                </label>
                <Input id="email" name="email" type="email" autoComplete="email" required />
                <Button type="submit">Send reset link</Button>
                <Link className="text-sm underline" href="/login">
                  Back to sign in
                </Link>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
