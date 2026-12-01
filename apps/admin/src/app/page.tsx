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

export default function AdminHomePage() {
  return (
    <PageShell>
      <Container className="py-16">
        <Stack className="gap-6">
          <div>
            <h1 className="font-display text-3xl font-semibold">Growexa Admin</h1>
            <p className="mt-2 text-ink-muted">
              Privileged routes require platform admin + MFA (SCRUM-72).
            </p>
          </div>
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Admin entry</CardTitle>
              <CardDescription>Public landing only. Sign in before /privileged.</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-3">
              <Link href="/login">
                <Button>Admin sign in</Button>
              </Link>
              <Link href="/privileged">
                <Button variant="outline">Open /privileged</Button>
              </Link>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </PageShell>
  );
}
