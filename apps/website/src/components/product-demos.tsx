"use client";

import { useEffect, useState } from "react";
import { cn } from "@growexa/ui";

type DemoTab = "instagram" | "whatsapp" | "ai" | "crm";

const tabs: { id: DemoTab; label: string }[] = [
  { id: "instagram", label: "Comment → DM" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "ai", label: "AI assist" },
  { id: "crm", label: "CRM" },
];

/**
 * Lightweight CSS-timed product demos. All content is simulated and labeled.
 * Respects prefers-reduced-motion via CSS utilities + paused frame.
 */
export function ProductDemos({ className }: { className?: string }) {
  const [tab, setTab] = useState<DemoTab>("instagram");
  const [tick, setTick] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1600);
    return () => window.clearInterval(id);
  }, [reduceMotion, tab]);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-bg-elevated shadow-[0_24px_60px_-36px_rgba(11,20,32,0.45)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-bg-muted/70 px-4 py-3">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
          Simulated demo
        </p>
        <div role="tablist" aria-label="Product demos" className="flex flex-wrap gap-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
                tab === item.id
                  ? "bg-ink text-bg-elevated"
                  : "text-ink-muted hover:bg-bg-elevated hover:text-ink",
              )}
              onClick={() => {
                setTab(item.id);
                setTick(0);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative min-h-[280px] p-5 sm:p-6" role="tabpanel">
        {tab === "instagram" ? <InstagramDemo frame={tick} staticFrame={reduceMotion} /> : null}
        {tab === "whatsapp" ? <WhatsAppDemo frame={tick} staticFrame={reduceMotion} /> : null}
        {tab === "ai" ? <AiDemo frame={tick} staticFrame={reduceMotion} /> : null}
        {tab === "crm" ? <CrmDemo frame={tick} staticFrame={reduceMotion} /> : null}
      </div>
    </div>
  );
}

function InstagramDemo({ frame, staticFrame }: { frame: number; staticFrame: boolean }) {
  const step = staticFrame ? 2 : frame % 4;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Panel title="Reel comment">
        <Bubble tone="muted">“Price?”</Bubble>
        <p
          className={cn(
            "mt-3 text-xs text-brand transition-opacity",
            step >= 1 ? "opacity-100" : "opacity-0",
          )}
        >
          Keyword matched → automation fired
        </p>
      </Panel>
      <Panel title="Auto DM">
        <Bubble tone="brand" className={cn(step >= 2 ? "opacity-100" : "opacity-40")}>
          Thanks for asking — here’s the link and next step.
        </Bubble>
        <p className={cn("mt-3 text-xs text-ink-muted", step >= 3 ? "opacity-100" : "opacity-0")}>
          Lead synced to CRM · illustrative only
        </p>
      </Panel>
    </div>
  );
}

function WhatsAppDemo({ frame, staticFrame }: { frame: number; staticFrame: boolean }) {
  const step = staticFrame ? 2 : frame % 3;
  return (
    <div className="space-y-3">
      <Panel title="Inbound WhatsApp">
        <Bubble tone="muted">Need a quote for 50 seats</Bubble>
      </Panel>
      <Panel title="Routed reply">
        <Bubble tone="brand" className={cn(step >= 1 ? "opacity-100" : "opacity-40")}>
          Got it — assigning an owner and logging the inquiry.
        </Bubble>
        <p className={cn("mt-3 text-xs text-ink-muted", step >= 2 ? "opacity-100" : "opacity-0")}>
          Channel automation stays approval-gated until Meta review clears.
        </p>
      </Panel>
    </div>
  );
}

function AiDemo({ frame, staticFrame }: { frame: number; staticFrame: boolean }) {
  const step = staticFrame ? 2 : frame % 3;
  return (
    <div className="space-y-3">
      <Panel title="Brief">
        <p className="text-sm text-ink">Draft a follow-up for a qualified agency lead.</p>
      </Panel>
      <Panel title="Suggested draft">
        <p
          className={cn(
            "text-sm leading-relaxed text-ink-muted transition-opacity",
            step >= 1 ? "opacity-100" : "opacity-30",
          )}
        >
          Hi Priya — sharing a short summary of how Growexa scopes Lead CRM for multi-client
          agencies. Happy to walk through a workspace demo this week.
        </p>
        <p className={cn("mt-3 text-xs text-signal", step >= 2 ? "opacity-100" : "opacity-0")}>
          AI Studio requires API keys + credits when live — demo text only.
        </p>
      </Panel>
    </div>
  );
}

function CrmDemo({ frame, staticFrame }: { frame: number; staticFrame: boolean }) {
  const step = staticFrame ? 2 : frame % 3;
  const stages = ["New", "Qualified", "Follow-up"];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {stages.map((stage, index) => (
        <div key={stage} className="rounded-xl border border-border bg-bg p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{stage}</p>
          <div
            className={cn(
              "mt-3 rounded-lg border border-border bg-bg-elevated p-3 text-sm transition-all",
              step === index ? "border-brand shadow-sm" : "opacity-70",
            )}
          >
            Acme inquiry
            <p className="mt-1 text-xs text-ink-muted">Owner assigned</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-bg p-4">
      <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink-muted">{title}</p>
      {children}
    </div>
  );
}

function Bubble({
  children,
  tone,
  className,
}: {
  children: React.ReactNode;
  tone: "muted" | "brand";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
        tone === "brand" ? "bg-brand text-white" : "bg-bg-elevated text-ink border border-border",
        className,
      )}
    >
      {children}
    </div>
  );
}
