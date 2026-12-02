"use client";

import { useEffect, useId, useState } from "react";
import { Container, Inline, cn } from "@growexa/ui";
import { CtaLink } from "../cta-link";
import { useInView, usePrefersReducedMotion, useTimedDemo } from "./use-demo-controls";

type Scenario = "instagram" | "whatsapp" | "crm";

const scenarios: { id: Scenario; label: string; blurb: string }[] = [
  {
    id: "instagram",
    label: "Instagram",
    blurb: "Comment → keyword → personalized DM → lead in CRM",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    blurb: "Inbound message → qualify → handoff → CRM update",
  },
  {
    id: "crm",
    label: "Lead CRM",
    blurb: "Inquiry → stage move → owner assigned → follow-up queued",
  },
];

const STEP_COUNT = 7;

export function SignatureHero() {
  const [scenario, setScenario] = useState<Scenario>("instagram");
  const reduceMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView(true);
  const demo = useTimedDemo({
    steps: STEP_COUNT,
    intervalMs: 1100,
    reduceMotion,
    inView,
  });

  useEffect(() => {
    demo.replay();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when scenario changes
  }, [scenario]);

  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_0%,rgba(14,124,116,0.28),transparent_45%),radial-gradient(ellipse_at_92%_8%,rgba(27,107,158,0.18),transparent_42%),linear-gradient(168deg,#071018_0%,#0b1a24_42%,#102832_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.22] [background-image:linear-gradient(rgba(45,212,191,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(45,212,191,0.08)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_28%,transparent_76%)] motion-safe:animate-[lattice-drift_28s_linear_infinite]"
      />
      <ParticleField />

      <Container className="relative grid min-h-[min(100svh,900px)] items-center gap-12 py-16 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-10 lg:py-20">
        <div className="text-white">
          <p className="font-display text-5xl font-semibold tracking-tight text-white motion-safe:animate-[fade-up_700ms_ease-out] sm:text-6xl lg:text-7xl">
            Growexa
          </p>
          <h1 className="mt-5 max-w-xl font-display text-3xl font-semibold tracking-tight text-white motion-safe:animate-[fade-up_700ms_ease-out_120ms_both] sm:text-4xl lg:text-[2.85rem] lg:leading-[1.1]">
            Turn conversations into customers. Automatically.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/70 motion-safe:animate-[fade-up_700ms_ease-out_220ms_both]">
            Comment-to-DM automation, WhatsApp workflows, AI Studio, Lead CRM, and marketplace
            booking — one commercial platform with honest availability labels until channels clear
            approval.
          </p>
          <Inline className="mt-9 gap-3 motion-safe:animate-[fade-up_700ms_ease-out_320ms_both]">
            <CtaLink href="/contact?intent=demo">Get started</CtaLink>
            <CtaLink
              href="#workflow-demo"
              variant="outline"
              className="border-white/25 bg-transparent text-white hover:bg-white/10"
            >
              See how it works
            </CtaLink>
          </Inline>
          <p className="mt-5 text-xs text-white/45 motion-safe:animate-[fade-up_700ms_ease-out_400ms_both]">
            Simulated demo below — no live messages leave your browser. Meta channels stay
            fail-closed until provider approval.
          </p>
        </div>

        <div
          ref={ref}
          id="workflow-demo"
          className="motion-safe:animate-[fade-up_800ms_ease-out_280ms_both]"
        >
          <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0c1620]/92 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.75)] backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-teal-300/80">
                Simulated workflow · illustrative
              </p>
              <DemoTransport
                playing={demo.playing}
                onPlay={demo.play}
                onPause={demo.pause}
                onReplay={demo.replay}
                reduceMotion={reduceMotion}
              />
            </div>

            <div
              role="tablist"
              aria-label="Workflow scenarios"
              className="flex flex-wrap gap-1 border-b border-white/10 px-3 py-2"
            >
              {scenarios.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={scenario === item.id}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-400",
                    scenario === item.id
                      ? "bg-teal-400/20 text-teal-200"
                      : "text-white/55 hover:bg-white/5 hover:text-white/85",
                  )}
                  onClick={() => setScenario(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <p className="border-b border-white/10 px-4 py-2 text-xs text-white/50">
              {scenarios.find((s) => s.id === scenario)?.blurb}
            </p>

            <div className="relative min-h-[340px] p-4 sm:p-5" role="tabpanel">
              {scenario === "instagram" ? <InstagramSequence step={demo.step} /> : null}
              {scenario === "whatsapp" ? <WhatsAppSequence step={demo.step} /> : null}
              {scenario === "crm" ? <CrmSequence step={demo.step} /> : null}
            </div>

            <StepRail step={demo.step} total={STEP_COUNT} scenario={scenario} />
          </div>
        </div>
      </Container>
    </section>
  );
}

function DemoTransport({
  playing,
  onPlay,
  onPause,
  onReplay,
  reduceMotion,
}: {
  playing: boolean;
  onPlay: () => void;
  onPause: () => void;
  onReplay: () => void;
  reduceMotion: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label="Demo playback">
      {reduceMotion ? (
        <span className="text-[11px] text-white/45">Static preview</span>
      ) : (
        <>
          <TransportButton
            label={playing ? "Pause demo" : "Play demo"}
            onClick={playing ? onPause : onPlay}
          >
            {playing ? "Pause" : "Play"}
          </TransportButton>
          <TransportButton label="Replay demo" onClick={onReplay}>
            Replay
          </TransportButton>
        </>
      )}
    </div>
  );
}

function TransportButton({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-white/75 transition-colors hover:border-teal-400/40 hover:bg-teal-400/10 hover:text-teal-100 focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
    >
      {children}
    </button>
  );
}

function StepRail({
  step,
  total,
  scenario,
}: {
  step: number;
  total: number;
  scenario: Scenario;
}) {
  const labels =
    scenario === "instagram"
      ? ["Comment", "Keyword", "Automate", "DM", "Lead", "CRM", "Done"]
      : scenario === "whatsapp"
        ? ["Inbound", "Qualify", "Route", "Reply", "Lead", "CRM", "Done"]
        : ["Inquiry", "Triage", "Stage", "Owner", "Task", "Update", "Done"];

  return (
    <ol className="grid grid-cols-7 gap-1 border-t border-white/10 px-3 py-3" aria-label="Workflow steps">
      {labels.slice(0, total).map((label, index) => (
        <li key={label} className="text-center">
          <span
            className={cn(
              "mx-auto mb-1 block h-1.5 w-full rounded-full transition-colors",
              index <= step ? "bg-teal-400" : "bg-white/15",
            )}
          />
          <span
            className={cn(
              "hidden text-[10px] sm:block",
              index === step ? "text-teal-200" : "text-white/35",
            )}
          >
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

function InstagramSequence({ step }: { step: number }) {
  const gid = useId();
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
      <PhoneFrame title="Instagram · sample">
        <div className="space-y-3">
          <div className="rounded-lg bg-white/5 p-3">
            <p className="text-[11px] text-white/40">Reel comment</p>
            <p
              className={cn(
                "mt-2 text-sm text-white transition-opacity",
                step >= 0 ? "opacity-100" : "opacity-30",
              )}
            >
              “Price?”
            </p>
          </div>
          <p
            className={cn(
              "text-xs font-medium text-amber-300/90 transition-opacity",
              step >= 1 ? "opacity-100" : "opacity-0",
            )}
          >
            Keyword matched: PRICE
          </p>
          <div
            className={cn(
              "rounded-lg border border-teal-400/30 bg-teal-400/10 p-3 transition-all",
              step >= 3 ? "opacity-100 translate-y-0" : "opacity-40 translate-y-1",
            )}
          >
            <p className="text-[11px] text-teal-200/80">Auto DM · illustrative</p>
            <p className="mt-2 text-sm text-white/90">
              Thanks for asking — here’s the link and next step.
            </p>
          </div>
        </div>
      </PhoneFrame>

      <div className="relative flex flex-col justify-between gap-4">
        <WorkflowSvg step={step} id={gid} />
        <div className="grid gap-2 sm:grid-cols-2">
          <StatusChip active={step >= 4} label="Lead captured" />
          <StatusChip active={step >= 5} label="CRM updated" />
          <StatusChip active={step >= 6} label="Workflow complete" className="sm:col-span-2" />
        </div>
      </div>
    </div>
  );
}

function WhatsAppSequence({ step }: { step: number }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <PhoneFrame title="WhatsApp · sample" tone="wa">
        <div className="space-y-2">
          <Bubble align="left" show={step >= 0}>
            Need a quote for 50 seats
          </Bubble>
          <Bubble align="right" show={step >= 3} brand>
            Got it — assigning an owner and logging the inquiry.
          </Bubble>
          <p
            className={cn(
              "pt-2 text-[11px] text-white/45 transition-opacity",
              step >= 2 ? "opacity-100" : "opacity-0",
            )}
          >
            Routed · approval-gated channel
          </p>
        </div>
      </PhoneFrame>
      <div className="flex flex-col justify-center gap-3">
        {[
          { at: 1, label: "Qualify intent" },
          { at: 2, label: "Route to owner" },
          { at: 4, label: "Create lead record" },
          { at: 5, label: "Sync to Lead CRM" },
          { at: 6, label: "Follow-up queued" },
        ].map((item) => (
          <div
            key={item.label}
            className={cn(
              "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all",
              step >= item.at
                ? "border-teal-400/35 bg-teal-400/10 text-teal-100"
                : "border-white/10 bg-white/[0.03] text-white/35",
            )}
          >
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold",
                step >= item.at ? "bg-teal-400 text-[#071018]" : "bg-white/10",
              )}
            >
              {step >= item.at ? "✓" : "·"}
            </span>
            <span className="text-sm">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CrmSequence({ step }: { step: number }) {
  const stages = [
    { name: "New", at: 0 },
    { name: "Qualified", at: 2 },
    { name: "Follow-up", at: 4 },
  ];
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {stages.map((stage, index) => {
          const active = step >= stage.at && (index === stages.length - 1 || step < stages[index + 1]!.at + 1);
          const filled = step >= stage.at;
          return (
            <div
              key={stage.name}
              className={cn(
                "rounded-xl border p-3 transition-all",
                filled ? "border-teal-400/30 bg-white/[0.04]" : "border-white/10 bg-transparent",
              )}
            >
              <p className="text-[11px] uppercase tracking-wide text-white/45">{stage.name}</p>
              <div
                className={cn(
                  "mt-3 rounded-lg border p-3 text-sm transition-all",
                  active
                    ? "border-teal-400/50 bg-teal-400/15 text-white shadow-[0_0_0_1px_rgba(45,212,191,0.2)]"
                    : filled
                      ? "border-white/15 bg-white/[0.03] text-white/70"
                      : "border-dashed border-white/10 text-white/25",
                )}
              >
                Acme inquiry
                <p className="mt-1 text-[11px] text-white/45">
                  {step >= 3 && index >= 1 ? "Owner: Priya" : "Unassigned"}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <StatusChip active={step >= 3} label="Owner assigned" />
        <StatusChip active={step >= 5} label="Task created" />
        <StatusChip active={step >= 6} label="Pipeline updated" />
      </div>
    </div>
  );
}

function WorkflowSvg({ step, id }: { step: number; id: string }) {
  const progress = Math.min(step / 6, 1);
  return (
    <svg viewBox="0 0 360 160" className="h-auto w-full" role="img" aria-label="Automation path">
      <defs>
        <linearGradient id={`${id}-line`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0E7C74" stopOpacity="0.3" />
          <stop offset={`${progress * 100}%`} stopColor="#2DD4BF" stopOpacity="1" />
          <stop offset="100%" stopColor="#1B6B9E" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <path
        d="M24 120 C80 120 90 40 160 40 S240 120 336 40"
        fill="none"
        stroke={`url(#${id}-line)`}
        strokeWidth="3"
        strokeLinecap="round"
        className="motion-safe:animate-[path-draw_1.2s_ease-out]"
      />
      {[
        { x: 24, y: 120, label: "IG", on: step >= 0 },
        { x: 160, y: 40, label: "Auto", on: step >= 2 },
        { x: 336, y: 40, label: "CRM", on: step >= 5 },
      ].map((node) => (
        <g key={node.label} transform={`translate(${node.x} ${node.y})`}>
          <circle
            r="14"
            fill={node.on ? "#0E7C74" : "#1a2733"}
            stroke={node.on ? "#2DD4BF" : "#2a3642"}
            strokeWidth="2"
          />
          {node.on ? <circle r="4" fill="#C98512" className="motion-safe:animate-pulse" /> : null}
          <text
            y="32"
            textAnchor="middle"
            fill={node.on ? "#E8EEF4" : "#6b7a88"}
            fontSize="11"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {node.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function PhoneFrame({
  title,
  children,
  tone = "ig",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "ig" | "wa";
}) {
  return (
    <div
      className={cn(
        "rounded-[1.35rem] border p-3 shadow-inner",
        tone === "wa" ? "border-emerald-400/20 bg-[#0a1a14]" : "border-white/12 bg-[#0a121a]",
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <p className="text-[11px] font-medium text-white/50">{title}</p>
        <span className="h-1.5 w-10 rounded-full bg-white/15" aria-hidden />
      </div>
      {children}
    </div>
  );
}

function Bubble({
  children,
  align,
  show,
  brand,
}: {
  children: React.ReactNode;
  align: "left" | "right";
  show: boolean;
  brand?: boolean;
}) {
  return (
    <div
      className={cn(
        "max-w-[90%] rounded-2xl px-3 py-2 text-sm leading-relaxed transition-all",
        align === "right" ? "ml-auto" : "",
        brand ? "bg-teal-500 text-[#071018]" : "bg-white/10 text-white",
        show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2",
      )}
    >
      {children}
    </div>
  );
}

function StatusChip({
  active,
  label,
  className,
}: {
  active: boolean;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2 text-xs font-medium transition-all",
        active
          ? "border-teal-400/40 bg-teal-400/15 text-teal-100"
          : "border-white/10 text-white/30",
        className,
      )}
    >
      {active ? "● " : "○ "}
      {label}
    </div>
  );
}

function ParticleField() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="absolute h-1 w-1 rounded-full bg-teal-300/40 motion-safe:animate-[float-particle_12s_ease-in-out_infinite]"
          style={{
            left: `${(i * 17) % 100}%`,
            top: `${(i * 29) % 100}%`,
            animationDelay: `${(i % 7) * 0.7}s`,
            opacity: 0.25 + (i % 5) * 0.08,
          }}
        />
      ))}
    </div>
  );
}
