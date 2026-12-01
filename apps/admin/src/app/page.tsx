import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  PageShell,
  Stack,
} from "@growexa/ui";

export default function AdminHomePage() {
  return (
    <PageShell>
      <Container className="py-16">
        <Stack className="gap-6">
          <div>
            <h1 className="font-display text-3xl font-semibold">Growexa Admin</h1>
            <p className="mt-2 text-ink-muted">
              Separate admin boundary. Privileged routes stay denied until auth + allowlist exist.
            </p>
          </div>
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Admin shell ready</CardTitle>
              <CardDescription>
                Public admin landing only. Visit /privileged to confirm the deny gate.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-ink-muted">Port 3002 · SCRUM-51</p>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </PageShell>
  );
}
