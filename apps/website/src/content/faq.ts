export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export const faqItems: FaqItem[] = [
  {
    id: "plans",
    question: "What plans are available today?",
    answer:
      "The current offer is an agency / business Lead CRM pilot and related services. Creator and brand SaaS plans are future scope. Exact plan names and meters await founder approval—see Pricing for inquiry CTAs.",
  },
  {
    id: "pricing",
    question: "Where can I see prices?",
    answer:
      "Published INR list prices are pending founder approval and CA review of GST. Request a pilot quote via Contact. Figures in internal business-rule drafts are unvalidated and are not customer prices.",
  },
  {
    id: "usage",
    question: "How is usage limited?",
    answer:
      "Pilot limits (seats, leads, clients) are agreed in the engagement SOW. Self-serve usage meters for SaaS are proposed but not approved for public list pricing yet.",
  },
  {
    id: "integrations",
    question: "Do you integrate with Instagram or WhatsApp?",
    answer:
      "Messaging and Meta-channel automation are approval-dependent and compliance-gated. They are not advertised as live MVP features. Status: pending product and compliance clearance.",
  },
  {
    id: "marketplace",
    question: "Is the creator marketplace live?",
    answer:
      "No. Marketplace discovery and booking are deferred. The Marketplace page is an introduction and waitlist only—no invented listings or metrics.",
  },
  {
    id: "cancellation",
    question: "What is the cancellation or refund policy?",
    answer:
      "Pending. Cancellation, settlement, and refund terms will be set in the signed pilot SOW / terms after legal review. We do not publish unapproved refund promises on the website.",
  },
  {
    id: "data",
    question: "Who owns pilot data?",
    answer:
      "Tenant data stays scoped to the organization. Export for org admins is part of the CRM path. Retention and processors are described in the draft Privacy Policy pending legal approval.",
  },
];
