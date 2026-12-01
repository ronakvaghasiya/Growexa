import { faqItems } from "../content/faq";

export function FaqAccordion() {
  return (
    <div className="divide-y divide-border border-y border-border">
      {faqItems.map((item) => (
        <details key={item.id} className="group py-4">
          <summary className="cursor-pointer list-none rounded-md py-1 font-medium text-ink marker:content-none focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
            <span className="flex items-start justify-between gap-4">
              <span>{item.question}</span>
              <span aria-hidden className="text-ink-muted transition group-open:rotate-45">
                +
              </span>
            </span>
          </summary>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-muted">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
