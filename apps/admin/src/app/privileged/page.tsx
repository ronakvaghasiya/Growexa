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
import { adminLogoutAction } from "@/lib/auth-actions";
import { createAdminSupabase } from "@/lib/supabase";

export default async function PrivilegedPage() {
  const supabase = await createAdminSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <PageShell>
      <Container className="py-16">
        <Stack className="gap-4">
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Privileged admin</CardTitle>
              <CardDescription>
                Reachable only with platform_admins membership + MFA AAL2.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-ink-muted">Signed in as {user?.email ?? "unknown"}</p>
              <form action={adminLogoutAction} className="mt-4">
                <Button type="submit" variant="secondary">
                  Log out
                </Button>
              </form>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </PageShell>
  );
}
