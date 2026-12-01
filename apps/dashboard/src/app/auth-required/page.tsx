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
} from "@growexa/ui";

export default function AuthRequiredPage() {
  return (
    <PageShell>
      <Container className="py-20">
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle>Authentication required</CardTitle>
            <CardDescription>
              Protected dashboard routes are unavailable until real auth is wired (SCRUM-8). No mock
              credentials are provided.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/">
              <Button variant="secondary">Back to dashboard home</Button>
            </Link>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
