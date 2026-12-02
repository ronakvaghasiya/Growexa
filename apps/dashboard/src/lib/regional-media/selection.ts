import { isValidUuid } from "./registration";

export type SelectionItemInput = {
  pageId: string;
  serviceId?: string | null;
  unitPriceMinor: number;
};

export type SelectionDraftResult =
  | {
      ok: true;
      value: {
        pageIds: string[];
        items: Array<{
          pageId: string;
          serviceId: string | null;
          unitPriceMinor: number;
          unavailable: boolean;
        }>;
      };
    }
  | { ok: false; error: string };

/**
 * Bulk multi-page campaign selection draft.
 * No duplicates; unavailable pages flagged (not silently dropped).
 */
export function buildSelectionDraft(input: {
  items: SelectionItemInput[];
  availableDirectoryIds: Set<string>;
}): SelectionDraftResult {
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: "empty_selection" };
  }
  if (input.items.length > 100) return { ok: false, error: "selection_too_large" };

  const seen = new Set<string>();
  const items: Array<{
    pageId: string;
    serviceId: string | null;
    unitPriceMinor: number;
    unavailable: boolean;
  }> = [];

  for (const raw of input.items) {
    if (!isValidUuid(raw.pageId)) return { ok: false, error: "invalid_page_id" };
    if (seen.has(raw.pageId)) return { ok: false, error: "duplicate_page" };
    seen.add(raw.pageId);

    if (!Number.isInteger(raw.unitPriceMinor) || raw.unitPriceMinor <= 0) {
      return { ok: false, error: "invalid_unit_price" };
    }

    const serviceId =
      typeof raw.serviceId === "string" && raw.serviceId.length > 0 ? raw.serviceId : null;
    if (serviceId !== null && !isValidUuid(serviceId)) {
      return { ok: false, error: "invalid_service_id" };
    }

    items.push({
      pageId: raw.pageId,
      serviceId,
      unitPriceMinor: raw.unitPriceMinor,
      unavailable: !input.availableDirectoryIds.has(raw.pageId),
    });
  }

  return {
    ok: true,
    value: {
      pageIds: items.map((i) => i.pageId),
      items,
    },
  };
}

export function isDuplicateSelectionItem(
  existing: Array<{ selectionId: string; pageId: string }>,
  candidate: { selectionId: string; pageId: string },
): boolean {
  return existing.some(
    (e) => e.selectionId === candidate.selectionId && e.pageId === candidate.pageId,
  );
}
