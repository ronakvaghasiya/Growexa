import Link from "next/link";
import { Badge, Button, EmptyState, Input } from "@growexa/ui";
import type { MetaGateStatus } from "@/lib/instagram/gates";
import type { AnalyticsRollup } from "@/lib/instagram/analytics";
import {
  createIgAutomationRuleAction,
  createIgReplyTemplateAction,
  toggleIgAutomationRuleAction,
} from "@/lib/instagram/ig-actions";
import { previewTemplate } from "@/lib/instagram/templates";

type PublicAccount = {
  igUserId: string;
  username: string | null;
  status: string;
  scopes: string[];
  expiresAt: number | null;
};

type TemplateRow = {
  id: string;
  name: string;
  body: string;
  variables: string[] | null;
  enabled: boolean;
};

type RuleRow = {
  id: string;
  name: string;
  trigger_type: string;
  keywords: string[] | null;
  reply_body: string | null;
  priority: number;
  enabled: boolean;
};

export function IgGateBanner({ gates }: { gates: MetaGateStatus }) {
  return (
    <div className="space-y-2 border-y border-border py-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={gates.liveSendAllowed ? "success" : "warning"}>
          {gates.liveSendAllowed ? "Live send unlocked" : "Not live — pending provider approval"}
        </Badge>
        <Badge variant="muted">
          App Review: {gates.reviewApproved ? "approved" : "pending"}
        </Badge>
      </div>
      {!gates.liveSendAllowed ? (
        <p className="text-ink-muted">
          Instagram messaging stays fail-closed. Reasons: {gates.reasons.join("; ")}. See{" "}
          <code className="text-xs">docs/META_APP_SETUP.md</code> — no fake “Connected to Instagram”.
        </p>
      ) : null}
    </div>
  );
}

export function IgAccountStatus({
  accounts,
  gates,
}: {
  accounts: PublicAccount[];
  gates: MetaGateStatus;
}) {
  const connectable = gates.appConfigured && gates.encryptionConfigured && gates.reviewApproved;

  if (accounts.length === 0) {
    return (
      <EmptyState
        title="Agency-managed / Not connected"
        description="Instagram OAuth stays gated until Meta App Review + credentials. Tokens are never displayed."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warning">Pending Meta approval</Badge>
            {connectable ? (
              <Link href="/api/instagram/oauth/start">
                <Button size="sm">Connect Instagram</Button>
              </Link>
            ) : (
              <Button size="sm" disabled>
                Connect Instagram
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
        <li key={a.igUserId} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-medium text-ink">{a.username || a.igUserId}</p>
            <p className="text-sm text-ink-muted">
              Status: {a.status}
              {a.expiresAt ? ` · expires ${new Date(a.expiresAt).toISOString()}` : ""}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Tokens are never displayed.</p>
          </div>
          <Badge variant={a.status === "connected" ? "success" : "muted"}>{a.status}</Badge>
        </li>
      ))}
    </ul>
  );
}

export function IgRuleBuilder({ templates }: { templates: TemplateRow[] }) {
  return (
    <form action={createIgAutomationRuleAction} className="grid max-w-xl gap-2">
      <Input name="name" placeholder="Rule name" required maxLength={120} />
      <label className="text-sm text-ink-muted">
        Trigger
        <select
          name="trigger_type"
          className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
          defaultValue="keyword_dm"
        >
          <option value="comment_to_dm">Comment → DM (private reply)</option>
          <option value="keyword_dm">Incoming DM keyword</option>
          <option value="story_reply">Story reply</option>
        </select>
      </label>
      <Input name="keywords" placeholder="Keywords (comma-separated)" />
      <Input name="priority" type="number" defaultValue={100} min={0} max={10000} />
      <label className="text-sm text-ink-muted">
        Template (optional)
        <select
          name="template_id"
          className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
          defaultValue=""
        >
          <option value="">Inline reply body</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <textarea
        name="reply_body"
        placeholder="Reply body (supports {{username}}, {{keyword}})"
        className="min-h-24 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
        maxLength={1000}
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="enabled" /> Enable rule (sends still Meta-gated)
      </label>
      <Button type="submit" size="sm">
        Save rule
      </Button>
      <p className="text-xs text-ink-muted">
        Native rule engine only — no customer-configurable n8n embedding.
      </p>
    </form>
  );
}

export function IgRulesList({ rules }: { rules: RuleRow[] }) {
  if (rules.length === 0) {
    return <p className="text-sm text-ink-muted">No rules yet.</p>;
  }
  return (
    <ul className="divide-y divide-border border-y border-border">
      {rules.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-medium">{r.name}</p>
            <p className="text-sm text-ink-muted">
              {r.trigger_type} · priority {r.priority}
              {r.keywords?.length ? ` · ${r.keywords.join(", ")}` : ""}
            </p>
            {r.reply_body ? (
              <p className="mt-1 text-xs text-ink-muted">
                Preview: {previewTemplate(r.reply_body, { username: "Ada", keyword: "price" })}
              </p>
            ) : null}
          </div>
          <form action={toggleIgAutomationRuleAction} className="flex items-center gap-2">
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="enabled" value={r.enabled ? "false" : "true"} />
            <Badge variant={r.enabled ? "success" : "muted"}>{r.enabled ? "on" : "off"}</Badge>
            <Button type="submit" size="sm" variant="outline">
              {r.enabled ? "Disable" : "Enable"}
            </Button>
          </form>
        </li>
      ))}
    </ul>
  );
}

export function IgTemplatesForm() {
  return (
    <form action={createIgReplyTemplateAction} className="grid max-w-xl gap-2">
      <Input name="name" placeholder="Template name" required maxLength={120} />
      <textarea
        name="body"
        required
        placeholder="Hi {{username}} — thanks for reaching out!"
        className="min-h-24 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
        maxLength={1000}
      />
      <Button type="submit" size="sm">
        Save template
      </Button>
    </form>
  );
}

export function IgAnalyticsPanel({ analytics }: { analytics: AnalyticsRollup }) {
  const t = analytics.totals;
  return (
    <div className="space-y-2 text-sm">
      <p className="text-ink-muted">
        Counts reconcile from automation events only — no invented reach/impressions.
      </p>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {(
          [
            ["Eligible", t.eligible],
            ["Delivered", t.delivered],
            ["Failed", t.failed],
            ["Denied", t.denied],
            ["Skipped", t.skipped],
            ["Deduped", t.deduped],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="border-b border-border py-2">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="font-display text-lg font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
