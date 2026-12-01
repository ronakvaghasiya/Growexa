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

export default function ResetPasswordPage() {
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
