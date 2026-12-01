import { AppFrame, Card, CardContent, CardDescription, CardHeader, CardTitle, Stack } from "@growexa/ui";

/**
 * Protected route placeholder — SCRUM-50.
 * No fake authentication; middleware denies unauthenticated access until auth epic lands.
 */
export default function ProtectedWorkspacePage() {
  return (
    <AppFrame
      sidebar={
        <Stack className="gap-2 text-sm">
          <p className="font-semibold">Workspace</p>
          <p className="text-ink-muted">Leads (soon)</p>
          <p className="text-ink-muted">Settings (soon)</p>
        </Stack>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Authenticated workspace placeholder</CardTitle>
          <CardDescription>
            This route is gated. Real session checks arrive with Database & Authentication (SCRUM-8).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-ink-muted">
            If you can see this in production without auth, the gate failed — treat as a blocker.
          </p>
        </CardContent>
      </Card>
    </AppFrame>
  );
}
