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
              Protected dashboard routes require a verified Supabase session.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Link href="/login">
              <Button>Sign in</Button>
            </Link>
            <Link href="/register">
              <Button variant="secondary">Create account</Button>
            </Link>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
