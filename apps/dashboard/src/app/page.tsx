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
              Sign in to manage leads, clients, and growth workflows.
            </p>
          </div>
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Get started</CardTitle>
              <CardDescription>
                Register, verify email, pick a role, then enter the protected workspace.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Link href="/login">
                <Button>Sign in</Button>
              </Link>
              <Link href="/register">
                <Button variant="secondary">Register</Button>
              </Link>
              <Link href="/app">
                <Button variant="outline">Enter /app</Button>
              </Link>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </PageShell>
  );
}
