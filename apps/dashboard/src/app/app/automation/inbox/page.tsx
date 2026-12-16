import type { Metadata } from "next";
import { Badge, Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import {
  addSimConversationNoteAction,
  draftSimInboxAiReplyAction,
} from "@/lib/workflows/inbox-ai-actions";
import { postSimulatedInboundAction } from "@/lib/workflows/workflow-actions";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isOpenAiConfigured } from "@/lib/ai/openai";

export const metadata: Metadata = { title: "Simulated inbox" };

type SimConversation = {
  id: string;
  channel: string;
  external_user: string;
  handover_state: string;
  last_message_at: string;
  tags?: string[] | null;
  unread_count?: number | null;
  notes?: string | null;
  assigned_to?: string | null;
};

type SimMessage = {
  id: string;
  conversation_id: string;
  direction: string;
  body: string;
  simulated: boolean;
  created_at: string;
};

export default async function SimulatedInboxPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/automation/inbox");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;

  if (!isFeatureEnabled("simulatedUnifiedInboxLive")) {
    return (
      <div className="space-y-6">
        <PageHeader title="Unified inbox (simulated)" description="Local sim_* threads only." />
        <GatedPanel
          title="Simulated inbox unavailable"
          description="Enable simulatedUnifiedInboxLive for local simulation threads."
          badge="Unavailable"
        />
      </div>
    );
  }

  let conversations: SimConversation[] = [];
  let messages: SimMessage[] = [];

  if (dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    const { data: convs } = await supabase
      .from("sim_conversations")
      .select(
        "id, channel, external_user, handover_state, last_message_at, tags, unread_count, notes, assigned_to",
      )
      .eq("organization_id", workspace.active.organizationId)
      .order("last_message_at", { ascending: false })
      .limit(50);
    conversations = (convs ?? []) as SimConversation[];
    if (conversations.length > 0) {
      const ids = conversations.map((c) => c.id);
      const { data: msgs } = await supabase
        .from("sim_messages")
        .select("id, conversation_id, direction, body, simulated, created_at")
        .in("conversation_id", ids)
        .order("created_at", { ascending: true })
        .limit(500);
      messages = (msgs ?? []) as SimMessage[];
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unified inbox (simulated)"
        description="Cross-channel threads from sim_conversations only. Live Meta / WABA send stays Unavailable — every message is labeled Simulated."
      />
      <Badge variant="warning">Simulated — never a live Meta thread</Badge>
      <ErrorBanner code={error} />

      <section className="space-y-3 rounded-lg border border-border p-4">
        <h2 className="font-display text-lg font-semibold">Post simulated inbound</h2>
        <form action={postSimulatedInboundAction} className="grid max-w-lg gap-2">
          <select
            name="channel"
            className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
            defaultValue="whatsapp"
            aria-label="Channel"
          >
            <option value="whatsapp">WhatsApp</option>
            <option value="instagram">Instagram</option>
            <option value="website">Website</option>
          </select>
          <Input name="externalUser" defaultValue="sim_user" aria-label="External user" />
          <Input name="text" required placeholder="Inbound message" aria-label="Message" />
          <Button type="submit" size="sm">
            Post simulated message
          </Button>
        </form>
      </section>

      {conversations.length === 0 ? (
        <EmptyState
          title="No simulated conversations"
          description="Honest empty — post a simulated inbound above. Zero threads ≠ fabricated Meta history."
          action={<Badge variant="warning">Simulated</Badge>}
        />
      ) : (
        <ul className="space-y-4">
          {conversations.map((c) => {
            const thread = messages.filter((m) => m.conversation_id === c.id);
            return (
              <li key={c.id} className="rounded-lg border border-border p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{c.external_user}</span>
                  <Badge variant="warning">{c.channel}</Badge>
                  <Badge variant="warning">Simulated</Badge>
                  <span className="text-ink-muted">handover: {c.handover_state}</span>
                  {(c.unread_count ?? 0) > 0 ? (
                    <Badge variant="info">unread {c.unread_count}</Badge>
                  ) : null}
                  {(c.tags ?? []).map((tag) => (
                    <Badge key={tag} variant="muted">
                      {tag}
                    </Badge>
                  ))}
                </div>
                {c.notes ? <p className="mb-2 text-xs text-ink-muted">Note: {c.notes}</p> : null}
                <ul className="space-y-1 text-sm">
                  {thread.map((m) => (
                    <li key={m.id} className="text-ink-muted">
                      <span className="font-medium text-ink">{m.direction}</span>: {m.body}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={draftSimInboxAiReplyAction}>
                    <input type="hidden" name="conversationId" value={c.id} />
                    <Button type="submit" size="sm" variant="secondary" disabled={!isOpenAiConfigured()}>
                      AI draft reply
                    </Button>
                  </form>
                  <form action={addSimConversationNoteAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="conversationId" value={c.id} />
                    <Input name="note" required placeholder="Internal note" aria-label="Note" />
                    <Button type="submit" size="sm" variant="outline">
                      Add note
                    </Button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
