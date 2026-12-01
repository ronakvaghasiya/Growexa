import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Container, PageShell, Stack } from "@growexa/ui";

export default function HomePage() {
  return (
    <PageShell>
      <Container className="py-20">
        <Stack className="gap-8">
          <div>
            <p className="font-display text-5xl font-semibold tracking-tight text-ink">Growexa</p>
            <p className="mt-3 max-w-xl text-lg text-ink-muted">
              Agency services and Lead CRM pilot. Marketplace and broader SaaS remain future scope.
            </p>
          </div>
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Public website shell</CardTitle>
              <CardDescription>
                Scaffold for SCRUM-49. Design tokens are provisional pending founder PRD/brand approval.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button>Primary CTA</Button>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </PageShell>
  );
}
