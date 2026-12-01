import { Container, cn } from "@growexa/ui";

export function Section({
  id,
  eyebrow,
  title,
  description,
  children,
  className,
  narrow,
}: {
  id?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <section id={id} className={cn("py-16 sm:py-20", className)}>
      <Container className={narrow ? "max-w-3xl" : undefined}>
        {(eyebrow || title || description) && (
          <div className={cn("mb-10", narrow ? "" : "max-w-2xl")}>
            {eyebrow ? (
              <p className="text-sm font-medium uppercase tracking-wide text-brand">{eyebrow}</p>
            ) : null}
            {title ? (
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {title}
              </h2>
            ) : null}
            {description ? <p className="mt-3 text-lg text-ink-muted">{description}</p> : null}
          </div>
        )}
        {children}
      </Container>
    </section>
  );
}
