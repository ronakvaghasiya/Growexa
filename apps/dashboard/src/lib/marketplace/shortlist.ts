const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ShortlistEntry = {
  organizationId: string;
  creatorProfileId: string;
};

export function validateShortlistMutation(input: {
  organizationId: string;
  creatorProfileId: string;
}): { ok: true } | { ok: false; error: string } {
  if (!UUID_RE.test(input.organizationId)) return { ok: false, error: "invalid_org" };
  if (!UUID_RE.test(input.creatorProfileId)) return { ok: false, error: "invalid_profile" };
  return { ok: true };
}

export function isDuplicateShortlist(
  existing: ShortlistEntry[],
  next: ShortlistEntry,
): boolean {
  return existing.some(
    (row) =>
      row.organizationId === next.organizationId &&
      row.creatorProfileId === next.creatorProfileId,
  );
}

/** Unavailable / private profiles are skipped safely — never invent a card. */
export function filterShortlistAgainstDirectory(input: {
  shortlistProfileIds: string[];
  availableDirectoryIds: Set<string>;
}): { visible: string[]; unavailable: string[] } {
  const visible: string[] = [];
  const unavailable: string[] = [];
  for (const id of input.shortlistProfileIds) {
    if (input.availableDirectoryIds.has(id)) visible.push(id);
    else unavailable.push(id);
  }
  return { visible, unavailable };
}
