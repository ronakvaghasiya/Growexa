import { Container, PageShell } from "@growexa/ui";
import { completeOnboardingAction } from "@/lib/auth-actions";
import { OnboardingWizard } from "@/components/onboarding-wizard";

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
        <OnboardingWizard errorParam={errorParam} completeAction={completeOnboardingAction} />
      </Container>
    </PageShell>
  );
}
