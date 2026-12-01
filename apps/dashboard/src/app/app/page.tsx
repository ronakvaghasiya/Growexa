import {
  AppFrame,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Stack,
} from "@growexa/ui";
import { logoutAction } from "@/lib/auth-actions";
import { createDashboardSupabase } from "@/lib/supabase";

export default async function ProtectedWorkspacePage() {
  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <AppFrame
      sidebar={
        <Stack className="gap-2 text-sm">
          <p className="font-semibold">Workspace</p>
          <p className="text-ink-muted">Leads (CRM next)</p>
          <p className="text-ink-muted">Settings</p>
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" size="sm">
              Log out
            </Button>
          </form>
        </Stack>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Authenticated workspace</CardTitle>
          <CardDescription>
            Session gated by middleware (verified email + completed onboarding).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-ink-muted">Signed in as {user?.email ?? "unknown"}</p>
        </CardContent>
      </Card>
    </AppFrame>
  );
}
