/** Plain-text CMS sanitization + field validation (mirrors SQL cms_sanitize_plain_text). */

export function sanitizeCmsPlainText(raw: string): string {
  let out = raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<[^>]*>/g, "");
  out = [...out]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || code >= 32;
    })
    .join("");
  return out.trim();
}

export function isValidCmsSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 1 && slug.length <= 120;
}

export type CmsUpsertInput = {
  id?: string;
  kind: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
};

export function validateCmsUpsert(
  input: CmsUpsertInput,
): { ok: true; value: Required<Pick<CmsUpsertInput, "kind" | "slug" | "title" | "summary" | "body">> & { id: string | null } } | { ok: false; error: string } {
  const kinds = new Set(["blog", "page", "faq"]);
  if (!kinds.has(input.kind)) return { ok: false, error: "invalid_kind" };

  const slug = input.slug.trim().toLowerCase();
  if (!isValidCmsSlug(slug)) return { ok: false, error: "invalid_slug" };

  const title = sanitizeCmsPlainText(input.title);
  const summary = sanitizeCmsPlainText(input.summary);
  const body = sanitizeCmsPlainText(input.body);

  if (title.length < 1 || title.length > 200) return { ok: false, error: "invalid_title" };
  if (summary.length > 500) return { ok: false, error: "invalid_summary" };
  if (body.length > 50000) return { ok: false, error: "invalid_body" };

  const id = input.id?.trim() || null;
  return {
    ok: true,
    value: { id, kind: input.kind, slug, title, summary, body },
  };
}

export function validateCmsStatus(status: string): status is "draft" | "published" | "archived" {
  return status === "draft" || status === "published" || status === "archived";
}
