/** Platform expense validation mirroring platform_expenses constraints. */

export type ExpenseCreateInput = {
  category: string;
  description: string;
  amountPaise: string;
  currency?: string;
  incurredOn: string;
  kind: string;
  reference?: string;
};

export type ExpenseCreateValue = {
  category: string;
  description: string;
  amountPaise: number;
  currency: string;
  incurredOn: string;
  kind: "actual" | "estimated";
  reference: string;
};

function stripTags(raw: string): string {
  return raw.replace(/<[^>]*>/g, "").trim();
}

export function validateExpenseCreate(
  input: ExpenseCreateInput,
): { ok: true; value: ExpenseCreateValue } | { ok: false; error: string } {
  const category = stripTags(input.category).slice(0, 80);
  const description = stripTags(input.description).slice(0, 500);
  const reference = stripTags(input.reference ?? "").slice(0, 200);
  const currency = (input.currency?.trim() || "INR").toUpperCase();
  const kind = input.kind.trim();
  const amountPaise = Number(input.amountPaise);
  const incurredOn = input.incurredOn.trim();

  if (category.length < 1) return { ok: false, error: "invalid_category" };
  if (description.length < 1) return { ok: false, error: "invalid_description" };
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) return { ok: false, error: "invalid_amount" };
  if (currency.length !== 3) return { ok: false, error: "invalid_currency" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(incurredOn)) return { ok: false, error: "invalid_date" };
  if (kind !== "actual" && kind !== "estimated") return { ok: false, error: "invalid_kind" };

  return {
    ok: true,
    value: { category, description, amountPaise, currency, incurredOn, kind, reference },
  };
}
