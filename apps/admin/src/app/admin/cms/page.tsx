import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:cms:read");
  return (
    <div className="space-y-6">
      <PageHeader
        title="CMS"
        description="Content management for the public website. No draft or published content exists in this environment."
      />
      <GatedPanel
        title="CMS unavailable — no live content"
        description="There is no CMS content schema or publish workflow yet. The public blog stays empty-honest. This panel is not a draft editor and does not show placeholder posts as live."
        badge="Unavailable"
      />
    </div>
  );
}
