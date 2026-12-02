import {
  BrandMark,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Input,
  PageShell,
  Stack,
} from "@growexa/ui";
import { adminLoginAction } from "@/lib/auth-actions";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const errorParam = typeof params.error === "string" ? params.error : null;

  return (
    <PageShell>
      <Container className="py-16">
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <div className="mb-3 flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-lg font-semibold tracking-tight text-ink">Growexa Admin</span>
            </div>
            <CardTitle>Admin sign in</CardTitle>
            <CardDescription>
              Platform admins only. Privileged routes require MFA (AAL2).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={adminLoginAction}>
              <Stack className="gap-3">
                {errorParam ? (
                  <p className="text-sm text-danger" role="alert">
                    {errorParam === "invalid_credentials"
                      ? "Invalid email or password."
                      : "Unable to sign in."}
                  </p>
                ) : null}
                <input type="hidden" name="next" value="/admin" />
                <label className="text-sm font-medium" htmlFor="email">
                  Email
                </label>
                <Input id="email" name="email" type="email" autoComplete="username" required />
                <label className="text-sm font-medium" htmlFor="password">
                  Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
                <Button type="submit">Sign in</Button>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
