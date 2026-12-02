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
import { SELF_SERVE_ROLES, type SelfServeRole } from "@growexa/auth";
import { completeOnboardingAction } from "@/lib/auth-actions";

const ROLE_LABELS: Record<SelfServeRole, string> = {
  agency: "Agency — manage clients, CRM, and delivery",
  business: "Business — lead CRM and automation",
  brand: "Brand — campaigns and creator discovery",
  creator: "Creator — AI Studio and marketplace profile",
};

function onboardingErrorMessage(code: string): string {
  switch (code) {
    case "invalid_role":
      return "Choose a valid workspace role. Platform admin cannot self-register.";
    case "org_required":
      return "Organization name is required.";
    case "onboarding_failed":
      return "Unable to complete onboarding. Try again or contact support.";
    case "supabase_unconfigured":
      return "Sign-in service is not configured yet.";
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
            <div className="mb-3 flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-lg font-semibold tracking-tight text-ink">
                Growexa
              </span>
            </div>
            <CardTitle>Set up your workspace</CardTitle>
            <CardDescription>
              Choose how you work. This creates your organization membership — you can invite teammates
              later from Settings.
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
                  Workspace type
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
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
                <label className="text-sm font-medium" htmlFor="organization_name">
                  Organization name
                </label>
                <Input
                  id="organization_name"
                  name="organization_name"
                  required
                  placeholder="Your company or brand"
                />
                <label className="text-sm font-medium" htmlFor="display_name">
                  Your display name
                </label>
                <Input id="display_name" name="display_name" placeholder="Optional" />
                <Button type="submit">Continue to workspace</Button>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </Container>
    </PageShell>
  );
}
