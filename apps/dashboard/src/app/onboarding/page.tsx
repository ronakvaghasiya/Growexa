import {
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
import { SELF_SERVE_ROLES } from "@growexa/auth";
import { completeOnboardingAction } from "@/lib/auth-actions";

function onboardingErrorMessage(code: string): string {
  switch (code) {
    case "invalid_role":
      return "Choose a valid self-serve role. Platform admin cannot self-register.";
    case "org_required":
      return "Organization name is required.";
    case "onboarding_failed":
      return "Unable to complete onboarding. Try again or contact support.";
    case "supabase_unconfigured":
      return "Supabase is not configured yet.";
    default:
      return "Unable to continue. Check your details and try again.";
  }
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const errorParam = typeof params.error === "string" ? params.error : null;

  return (
    <PageShell>
      <Container className="py-16">
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <CardTitle>Choose your role</CardTitle>
            <CardDescription>
              Creates your workspace membership transactionally. Platform admin cannot self-register.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={completeOnboardingAction}>
              <Stack className="gap-3">
                {errorParam ? (
                  <p className="text-sm text-danger" role="alert">
                    {onboardingErrorMessage(errorParam)}
                  </p>
                ) : null}
                <label className="text-sm font-medium" htmlFor="role">
                  Role
                </label>
                <select
                  id="role"
                  name="role"
                  required
                  className="flex h-10 w-full rounded-md border border-border bg-bg-elevated px-3 text-sm"
                  defaultValue="agency"
                >
                  {SELF_SERVE_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
                <label className="text-sm font-medium" htmlFor="organization_name">
                  Organization name
                </label>
                <Input id="organization_name" name="organization_name" required />
                <label className="text-sm font-medium" htmlFor="display_name">
                  Display name
                </label>
                <Input id="display_name" name="display_name" />
                <Button type="submit">Continue to workspace</Button>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
