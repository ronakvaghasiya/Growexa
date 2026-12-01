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

export default function DashboardHomePage() {
  return (
    <PageShell>
      <Container className="py-16">
        <Stack className="gap-6">
          <div>
            <h1 className="font-display text-3xl font-semibold">Growexa Dashboard</h1>
            <p className="mt-2 text-ink-muted">
              Customer app shell. Protected routes require real authentication — no fake login.
            </p>
          </div>
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Protected area</CardTitle>
              <CardDescription>
                Placeholder entry to authenticated workspace. Auth is not implemented yet.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/app">
                <Button>Enter /app (auth gate)</Button>
              </Link>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </PageShell>
  );
}
