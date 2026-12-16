"use client";

import { useState } from "react";
import { Button, Inline, cn } from "@growexa/ui";
import type { BillingPeriod, PricingPlan } from "../content/pricing";
import { BorderBeam } from "./border-beam";
import { CtaLink } from "./cta-link";

export function PricingPlans({
  plans,
  disclaimer,
  anyPricesApproved,
  sourceLabel,
}: {
  plans: PricingPlan[];
  disclaimer: string;
  anyPricesApproved: boolean;
  sourceLabel?: string;
}) {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");

  return (
    <div>
      {!anyPricesApproved ? (
        <p
          className="mb-4 inline-flex rounded-md border border-border bg-bg-muted/50 px-2.5 py-1 text-xs font-medium uppercase tracking-wide text-ink-muted"
          role="status"
        >
          Draft — prices not approved
        </p>
      ) : (
        <p
          className="mb-4 inline-flex rounded-md border border-border bg-bg-muted/50 px-2.5 py-1 text-xs font-medium uppercase tracking-wide text-ink-muted"
          role="status"
        >
          Approved catalog amounts · checkout still gated
        </p>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="max-w-2xl text-sm text-ink-muted">{disclaimer}</p>
        <div
          role="group"
          aria-label="Billing period"
          className="inline-flex rounded-md border border-border bg-bg-elevated p-1"
        >
          {(["monthly", "yearly"] as const).map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={period === value ? "primary" : "ghost"}
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
            >
              {value === "monthly" ? "Monthly" : "Yearly"}
            </Button>
          ))}
        </div>
      </div>

      <ul className="mt-10 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => {
          const display = period === "monthly" ? plan.monthlyDisplay : plan.yearlyDisplay;
          const body = (
            <div className={cn("flex h-full flex-col p-6", plan.highlighted && "shadow-sm")}>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                {plan.segment}
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-ink">{plan.name}</h2>
              <p className="mt-3 text-sm text-ink-muted">{plan.summary}</p>
              <p className="mt-6 font-display text-3xl font-semibold text-ink">{display}</p>
              <p className="mt-1 text-xs text-ink-muted">
                {period === "yearly" ? "Yearly display" : "Monthly display"} · taxes & limits on quote
              </p>
              <ul className="mt-6 space-y-2 text-sm text-ink-muted">
                {plan.limits.map((limit) => (
                  <li key={limit}>· {limit}</li>
                ))}
              </ul>
              <ul className="mt-4 space-y-1 text-xs text-ink-muted">
                {plan.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
              <Inline className="mt-auto pt-8">
                <CtaLink href={plan.ctaHref} size="md">
                  {plan.ctaLabel}
                </CtaLink>
              </Inline>
            </div>
          );

          return (
            <li key={plan.id} className="h-full">
              {plan.highlighted ? (
                <BorderBeam active className="h-full">
                  {body}
                </BorderBeam>
              ) : (
                <div className="flex h-full flex-col rounded-lg border border-border bg-bg-elevated">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-8 text-sm text-ink-muted">
        No live checkout. Billing activates after approved list prices and payment provider readiness.
        {sourceLabel ? ` Source: ${sourceLabel}.` : null}
      </p>
    </div>
  );
}
