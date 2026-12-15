import Link from "next/link";
import { Badge, Button, EmptyState, Input } from "@growexa/ui";
import type { WaGateStatus } from "@/lib/whatsapp/gates";
import type { WaAnalyticsRollup } from "@/lib/whatsapp/analytics";
import {
  createWaTemplateAction,
  deleteWaKnowledgeAction,
  handoverWaConversationAction,
  ingestWaKnowledgeAction,
  recordWaConsentAction,
} from "@/lib/whatsapp/wa-actions";

type PublicAccount = {
  phoneNumberId: string;
  wabaId: string;
  displayPhone: string | null;
  displayName: string | null;
  status: string;
  scopes: string[];
  expiresAt: number | null;
};

type TemplateRow = {
  id: string;
  name: string;
  language: string;
  category: string;
  body: string;
  provider_status: string;
  enabled: boolean;
};

type ConversationRow = {
  id: string;
  wa_user_id: string;
  status: string;
  handover_state: string;
  last_message_at: string | null;
};

type KnowledgeRow = {
  id: string;
  title: string;
  mime_type: string;
  byte_size: number;
};

export function WaGateBanner({ gates }: { gates: WaGateStatus }) {
  return (
    <div className="space-y-2 border-y border-border py-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={gates.liveSendAllowed ? "success" : "warning"}>
          {gates.liveSendAllowed ? "Live send unlocked" : "Not live — pending provider approval"}
        </Badge>
        <Badge variant="muted">
          App Review: {gates.reviewApproved ? "approved" : "pending"}
        </Badge>
        <Badge variant="muted">WABA: {gates.wabaConfigured ? "env present" : "missing"}</Badge>
      </div>
      {!gates.liveSendAllowed ? (
        <p className="text-ink-muted">
          WhatsApp Cloud API stays fail-closed. Reasons: {gates.reasons.join("; ")}. See{" "}
          <code className="text-xs">docs/WHATSAPP_SETUP.md</code> — no unsolicited messaging.
        </p>
      ) : null}
    </div>
  );
}

export function WaAccountStatus({
  accounts,
  gates,
}: {
  accounts: PublicAccount[];
  gates: WaGateStatus;
}) {
  const connectable =
    gates.appConfigured && gates.encryptionConfigured && gates.reviewApproved;

  if (accounts.length === 0) {
    return (
      <EmptyState
        title="Agency-managed / Not connected"
        description="WhatsApp Embedded Signup stays gated until Meta App Review + WABA credentials. Tokens are never displayed."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warning">Pending WABA / Meta approval</Badge>
            {connectable ? (
              <Link href="/api/whatsapp/oauth/start">
                <Button size="sm">Connect WhatsApp</Button>
              </Link>
            ) : (
              <Button size="sm" disabled>
                Connect WhatsApp
              </Button>
            )}
          </div>
        }
      />
    );
  }

  return (
    <ul className="divide-y divide-border border-y border-border">
      {accounts.map((a) => (
        <li key={a.phoneNumberId} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-medium text-ink">{a.displayName || a.displayPhone || a.phoneNumberId}</p>
            <p className="text-sm text-ink-muted">
              Status: {a.status}
              {a.expiresAt ? ` · expires ${new Date(a.expiresAt).toISOString()}` : ""}
            </p>
          </div>
          <Badge variant={a.status === "connected" ? "success" : "muted"}>{a.status}</Badge>
        </li>
      ))}
    </ul>
  );
}

export function WaInboxPanel({ conversations }: { conversations: ConversationRow[] }) {
  if (conversations.length === 0) {
    return (
      <EmptyState
        title="No WhatsApp conversations"
        description="WhatsApp-channel inbox only — unified IG+WA product stays Unavailable. Inbound webhooks populate tenant-scoped rows after signature verification — honest empty ≠ fabricated threads."
        action={<Badge variant="warning">Not live — pending provider approval</Badge>}
      />
    );
  }
  return (
    <ul className="divide-y divide-border border-y border-border text-sm">
      {conversations.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-medium text-ink">{c.wa_user_id}</p>
            <p className="text-ink-muted">
              {c.status} · handover {c.handover_state}
              {c.last_message_at ? ` · ${new Date(c.last_message_at).toISOString()}` : ""}
            </p>
          </div>
          <form action={handoverWaConversationAction} className="flex items-center gap-2">
            <input type="hidden" name="conversation_id" value={c.id} />
            <input type="hidden" name="to_state" value="human" />
            <Button type="submit" size="sm" variant="outline" disabled={c.handover_state === "human"}>
              Take over
            </Button>
          </form>
        </li>
      ))}
    </ul>
  );
}

export function WaTemplatesForm() {
  return (
    <form action={createWaTemplateAction} className="grid max-w-xl gap-2">
      <Input name="name" placeholder="template_name" maxLength={120} required />
      <Input name="language" placeholder="en" defaultValue="en" maxLength={16} />
      <Input name="category" placeholder="utility|marketing|authentication|service" defaultValue="utility" />
      <Input name="body" placeholder="Hello {{name}}" maxLength={4096} required />
      <p className="text-xs text-ink-muted">
        Provider status starts as pending — only approved templates are sendable.
      </p>
      <Button type="submit" size="sm">
        Save template draft
      </Button>
    </form>
  );
}

export function WaTemplatesList({ templates }: { templates: TemplateRow[] }) {
  if (templates.length === 0) return null;
  return (
    <ul className="divide-y divide-border border-y border-border text-sm">
      {templates.map((t) => (
        <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span>
            <span className="font-medium">{t.name}</span>
            <span className="text-ink-muted">
              {" "}
              · {t.language} · {t.category} — {t.body}
            </span>
          </span>
          <Badge variant={t.provider_status === "approved" ? "success" : "muted"}>
            {t.provider_status}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export function WaKnowledgeForm({ docs }: { docs: KnowledgeRow[] }) {
  return (
    <div className="space-y-4">
      <form action={ingestWaKnowledgeAction} className="grid max-w-xl gap-2">
        <Input name="title" placeholder="Doc title" maxLength={200} required />
        <textarea
          name="content"
          required
          maxLength={100000}
          rows={4}
          className="rounded-md border border-border bg-transparent px-3 py-2 text-sm"
          placeholder="Plain text / markdown (untrusted for the model)"
        />
        <input type="hidden" name="mime_type" value="text/plain" />
        <Button type="submit" size="sm">
          Ingest knowledge doc
        </Button>
      </form>
      {docs.length > 0 ? (
        <ul className="divide-y divide-border border-y border-border text-sm">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-2 py-2">
              <span>
                {d.title}{" "}
                <span className="text-ink-muted">
                  ({d.mime_type}, {d.byte_size}B)
                </span>
              </span>
              <form action={deleteWaKnowledgeAction}>
                <input type="hidden" name="id" value={d.id} />
                <Button type="submit" size="sm" variant="ghost">
                  Delete
                </Button>
              </form>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function WaConsentForm() {
  return (
    <form action={recordWaConsentAction} className="grid max-w-xl gap-2">
      <Input name="wa_user_id" placeholder="WhatsApp user id / phone" required />
      <Input name="source" placeholder="Source" defaultValue="manual" />
      <Input name="evidence" placeholder="Evidence note (optional)" />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="action" value="opt_in" size="sm">
          Record opt-in
        </Button>
        <Button type="submit" name="action" value="opt_out" size="sm" variant="outline">
          Record opt-out
        </Button>
      </div>
    </form>
  );
}

export function WaAnalyticsPanel({ analytics }: { analytics: WaAnalyticsRollup }) {
  const { totals } = analytics;
  return (
    <div className="space-y-2 text-sm">
      <p className="text-ink-muted">
        Tenant-scoped outcomes only — no invented reach. Est. cost USD: {analytics.estimatedCostUsd}
      </p>
      <ul className="flex flex-wrap gap-3">
        {(Object.keys(totals) as (keyof typeof totals)[]).map((k) => (
          <li key={k}>
            <Badge variant="muted">
              {k}: {totals[k]}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
