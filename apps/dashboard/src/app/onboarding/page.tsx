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

export default function OnboardingPage() {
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
