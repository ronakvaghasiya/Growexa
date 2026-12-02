"use client";

import { useState } from "react";
import { cn } from "@growexa/ui";
import { useInView, usePrefersReducedMotion, useTimedDemo } from "./use-demo-controls";

export function InstagramAutomationDemo() {
  const reduceMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView();
  const demo = useTimedDemo({ steps: 5, intervalMs: 1400, reduceMotion, inView });

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border border-border bg-bg-elevated">
      <DemoBar
        label="Instagram comment → DM · simulated"
        playing={demo.playing}
        reduceMotion={reduceMotion}
        onPlay={demo.play}
        onPause={demo.pause}
        onReplay={demo.replay}
      />
      <div className="grid gap-0 md:grid-cols-2">
        <div className="border-b border-border p-5 md:border-b-0 md:border-r">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Trigger</p>
          <div className="mt-4 space-y-3">
            <MessageRow active={demo.step >= 0} who="viewer" text="“Link please”" />
            <MessageRow active={demo.step >= 1} who="system" text="Keyword LINK matched" signal />
            <MessageRow active={demo.step >= 2} who="system" text="Automation armed" />
          </div>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Outcome</p>
          <div
            className={cn(
              "mt-4 rounded-xl border p-4 transition-all",
              demo.step >= 3 ? "border-brand/40 bg-brand/5" : "border-border opacity-50",
            )}
          >
            <p className="text-sm font-medium text-ink">Personalized DM</p>
            <p className="mt-2 text-sm text-ink-muted">
              Here’s the offer page — reply YES if you want a callback.
            </p>
          </div>
          <p
            className={cn(
              "mt-3 text-xs font-medium text-success transition-opacity",
              demo.step >= 4 ? "opacity-100" : "opacity-0",
            )}
          >
            Lead synced to CRM · illustrative only · Meta stays approval-gated
          </p>
        </div>
      </div>
    </div>
  );
}

export function WhatsAppAutomationDemo() {
  const reduceMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView();
  const demo = useTimedDemo({ steps: 4, intervalMs: 1500, reduceMotion, inView });

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border border-border bg-[#0b1420] text-white">
      <DemoBar
        label="WhatsApp human handover · simulated"
        dark
        playing={demo.playing}
        reduceMotion={reduceMotion}
        onPlay={demo.play}
        onPause={demo.pause}
        onReplay={demo.replay}
      />
      <div className="grid gap-6 p-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-3 rounded-xl bg-white/[0.04] p-4">
          <ChatBubble side="in" show={demo.step >= 0}>
            Can someone help with pricing for agencies?
          </ChatBubble>
          <ChatBubble side="bot" show={demo.step >= 1}>
            Sharing a short overview — connecting you to an owner now.
          </ChatBubble>
          <ChatBubble side="human" show={demo.step >= 2}>
            Hi — I’m Priya from delivery. Happy to walk through Lead CRM.
          </ChatBubble>
        </div>
        <div className="flex flex-col justify-center gap-3">
          {[
            { at: 1, label: "Bot acknowledges" },
            { at: 2, label: "Human takeover" },
            { at: 3, label: "CRM note attached" },
          ].map((row) => (
            <div
              key={row.label}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm transition-colors",
                demo.step >= row.at
                  ? "border-teal-400/40 bg-teal-400/10 text-teal-100"
                  : "border-white/10 text-white/35",
              )}
            >
              {row.label}
            </div>
          ))}
          <p className="text-[11px] text-white/40">
            Channel automation remains fail-closed until Meta App Review clears.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ConnectedWorkflowDemo() {
  const reduceMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView();
  const demo = useTimedDemo({ steps: 6, intervalMs: 1200, reduceMotion, inView });
  const nodes = ["Comment", "Keyword", "DM", "Lead", "CRM", "Task"];

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border border-border bg-bg-elevated p-5 sm:p-8">
      <DemoBar
        label="End-to-end lattice · simulated"
        playing={demo.playing}
        reduceMotion={reduceMotion}
        onPlay={demo.play}
        onPause={demo.pause}
        onReplay={demo.replay}
        bare
      />
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {nodes.map((node, index) => (
          <div key={node} className="flex items-center gap-2 sm:gap-3">
            <div
              className={cn(
                "min-w-[4.5rem] rounded-xl border px-3 py-3 text-center text-sm font-medium transition-all",
                demo.step >= index
                  ? "border-brand bg-brand/10 text-ink shadow-sm"
                  : "border-border text-ink-muted",
              )}
            >
              {node}
            </div>
            {index < nodes.length - 1 ? (
              <span
                aria-hidden
                className={cn(
                  "hidden h-0.5 w-6 rounded-full sm:block",
                  demo.step > index ? "bg-brand" : "bg-border",
                )}
              />
            ) : null}
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-ink-muted">
        One path from conversation to follow-up — no invented conversion rates.
      </p>
    </div>
  );
}

export function AiStudioDemo() {
  const reduceMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView();
  const demo = useTimedDemo({ steps: 4, intervalMs: 1300, reduceMotion, inView });
  const lines = [
    "Hook: Stop answering the same comment twice.",
    "Body: Route keyword replies into a branded DM sequence.",
    "CTA: Book a workspace walkthrough this week.",
  ];

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border border-border bg-bg-elevated">
      <DemoBar
        label="AI Studio draft · key-gated when live"
        playing={demo.playing}
        reduceMotion={reduceMotion}
        onPlay={demo.play}
        onPause={demo.pause}
        onReplay={demo.replay}
      />
      <div className="grid gap-0 md:grid-cols-2">
        <div className="border-b border-border p-5 md:border-b-0 md:border-r">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Brief</p>
          <p className="mt-3 text-sm text-ink">
            Draft a Reel caption that explains comment-to-DM for agency buyers.
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Suggested draft</p>
          <ul className="mt-3 space-y-2">
            {lines.map((line, index) => (
              <li
                key={line}
                className={cn(
                  "rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink-muted transition-opacity",
                  demo.step > index ? "opacity-100" : "opacity-25",
                )}
              >
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-signal">
            Generation requires API keys + credits when live — demo text only.
          </p>
        </div>
      </div>
    </div>
  );
}

export function CrmPipelineDemo() {
  const reduceMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView();
  const demo = useTimedDemo({ steps: 4, intervalMs: 1400, reduceMotion, inView });
  const stages = ["New", "Qualified", "Follow-up", "Won"];

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border border-border bg-bg-elevated p-5">
      <DemoBar
        label="Lead CRM pipeline · simulated board"
        playing={demo.playing}
        reduceMotion={reduceMotion}
        onPlay={demo.play}
        onPause={demo.pause}
        onReplay={demo.replay}
        bare
      />
      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        {stages.map((stage, index) => (
          <div key={stage} className="rounded-xl border border-border bg-bg p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">{stage}</p>
            <div
              className={cn(
                "mt-3 rounded-lg border bg-bg-elevated p-3 text-sm transition-all",
                demo.step === index
                  ? "border-brand shadow-[0_8px_24px_-16px_rgba(14,124,116,0.8)]"
                  : demo.step > index
                    ? "border-border opacity-60"
                    : "border-dashed border-border opacity-35",
              )}
            >
              Northwind inquiry
              <p className="mt-1 text-xs text-ink-muted">
                {demo.step >= 1 && index >= 1 ? "Owner: Alex" : "Needs owner"}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AudienceUseCases() {
  const tabs = [
    {
      id: "creators",
      label: "Creators",
      problem: "Comments and DMs pile up while you create.",
      workflow: "Keyword automations turn intent into tracked conversations.",
      outcome: "More qualified replies without living in the inbox.",
      href: "/for/creators",
      gate: "Studio tooling is key-gated until activation.",
    },
    {
      id: "brands",
      label: "Brands",
      problem: "Creator discovery and campaign ops are scattered.",
      workflow: "Shortlist creators, brief campaigns, track delivery states.",
      outcome: "A single ops surface once marketplace activates.",
      href: "/for/brands",
      gate: "Marketplace listings stay empty until activation.",
    },
    {
      id: "agencies",
      label: "Agencies",
      problem: "Client pipelines blur across tools and spreadsheets.",
      workflow: "Tenant-scoped Lead CRM with client workspaces and follow-ups.",
      outcome: "Delivery teams see stages, owners, and next actions.",
      href: "/for/agencies",
      gate: "Lead CRM is live for pilot workspaces.",
    },
    {
      id: "businesses",
      label: "Businesses",
      problem: "Inquiries arrive faster than your team can triage.",
      workflow: "Capture → stage → remind — with honest channel gates.",
      outcome: "Operational discipline without fake dashboards.",
      href: "/for/businesses",
      gate: "Messaging channels wait on provider approval.",
    },
  ] as const;
  const [active, setActive] = useState<(typeof tabs)[number]["id"]>("agencies");
  const current = tabs.find((t) => t.id === active) ?? tabs[2];

  return (
    <div>
      <div role="tablist" aria-label="Audience use cases" className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active === tab.id}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
              active === tab.id
                ? "bg-ink text-bg-elevated"
                : "bg-bg-muted text-ink-muted hover:text-ink",
            )}
            onClick={() => setActive(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        className="mt-8 grid gap-8 border-t border-border pt-8 lg:grid-cols-3"
      >
        <UseCaseBlock title="Problem" body={current.problem} />
        <UseCaseBlock title="Workflow" body={current.workflow} />
        <UseCaseBlock title="Outcome" body={current.outcome} />
      </div>
      <p className="mt-6 text-sm text-ink-muted">{current.gate}</p>
      <a
        href={current.href}
        className="mt-3 inline-flex text-sm font-medium text-brand underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Explore {current.label.toLowerCase()} path
      </a>
    </div>
  );
}

function UseCaseBlock({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-brand">{title}</p>
      <p className="mt-2 font-display text-xl font-semibold text-ink">{body}</p>
    </div>
  );
}

function DemoBar({
  label,
  playing,
  reduceMotion,
  onPlay,
  onPause,
  onReplay,
  dark,
  bare,
}: {
  label: string;
  playing: boolean;
  reduceMotion: boolean;
  onPlay: () => void;
  onPause: () => void;
  onReplay: () => void;
  dark?: boolean;
  bare?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        bare ? "" : "border-b px-4 py-3",
        dark ? "border-white/10" : "border-border bg-bg-muted/50",
      )}
    >
      <p
        className={cn(
          "text-[11px] font-medium uppercase tracking-[0.14em]",
          dark ? "text-teal-300/80" : "text-ink-muted",
        )}
      >
        {label}
      </p>
      {reduceMotion ? (
        <span className={cn("text-[11px]", dark ? "text-white/40" : "text-ink-muted")}>
          Static preview
        </span>
      ) : (
        <div className="flex gap-1.5">
          <MiniBtn dark={dark} onClick={playing ? onPause : onPlay}>
            {playing ? "Pause" : "Play"}
          </MiniBtn>
          <MiniBtn dark={dark} onClick={onReplay}>
            Replay
          </MiniBtn>
        </div>
      )}
    </div>
  );
}

function MiniBtn({
  children,
  onClick,
  dark,
}: {
  children: React.ReactNode;
  onClick: () => void;
  dark?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
        dark
          ? "border-white/15 text-white/75 hover:bg-white/10"
          : "border-border text-ink-muted hover:bg-bg-elevated hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function MessageRow({
  active,
  who,
  text,
  signal,
}: {
  active: boolean;
  who: string;
  text: string;
  signal?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2.5 transition-all",
        active ? "border-border bg-bg opacity-100" : "border-transparent opacity-30",
        signal && active ? "border-signal/40 bg-signal/5" : "",
      )}
    >
      <p className="text-[11px] uppercase tracking-wide text-ink-muted">{who}</p>
      <p className="mt-1 text-sm text-ink">{text}</p>
    </div>
  );
}

function ChatBubble({
  children,
  side,
  show,
}: {
  children: React.ReactNode;
  side: "in" | "bot" | "human";
  show: boolean;
}) {
  const styles =
    side === "in"
      ? "mr-auto bg-white/10 text-white"
      : side === "bot"
        ? "ml-auto bg-teal-500/90 text-[#071018]"
        : "ml-auto bg-accent text-white";
  return (
    <div
      className={cn(
        "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed transition-all",
        styles,
        show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2",
      )}
    >
      {children}
    </div>
  );
}
