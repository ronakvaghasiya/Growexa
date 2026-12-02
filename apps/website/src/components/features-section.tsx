import Link from "next/link";
import { homepageFeatures } from "../content/features";
import { Section } from "./section";
import { StatusBadge } from "./status-badge";

export function FeaturesSection() {
  return (
    <Section
      id="features"
      eyebrow="What Growexa is building"
      title="Lead CRM live. Studio, automation, and marketplace labeled honestly until activation."
      description="Feature cards distinguish live capabilities from modules that require provider approval before activation."
    >
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {homepageFeatures.map((feature) => (
          <li key={feature.id}>
            <article className="h-full border-t border-border pt-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-xl font-semibold text-ink">{feature.title}</h3>
                <StatusBadge availability={feature.availability} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{feature.description}</p>
              {feature.href ? (
                <Link
                  href={feature.href}
                  className="mt-4 inline-flex text-sm font-medium text-brand underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Learn more
                </Link>
              ) : null}
            </article>
          </li>
        ))}
      </ul>
    </Section>
  );
}
