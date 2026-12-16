import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getRegionalMediaGates, prepareImportPreview } from "@/lib/regional-media";
import { fetchExistingHandles } from "@/lib/regional-media/repo";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/**
 * Authorized Gujarat directory import preview — fail-closed.
 * Requires session + source/date/permission; no scraping; returns preview errors.
 */
export async function POST(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/regional-media");
  const gates = getRegionalMediaGates();
  if (!gates.importAllowed) {
    return NextResponse.json(
      { error: "regional_media_import_gated", reasons: gates.reasons },
      { status: 503 },
    );
  }

  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const payload = (body ?? {}) as Record<string, unknown>;
  const rawRows = Array.isArray(payload.rows) ? payload.rows : [];
  const existingHandles = await fetchExistingHandles();

  const prepared = prepareImportPreview({
    draft: {
      sourceName: typeof payload.sourceName === "string" ? payload.sourceName : "",
      sourceDate: typeof payload.sourceDate === "string" ? payload.sourceDate : "",
      permissionNote: typeof payload.permissionNote === "string" ? payload.permissionNote : "",
      rows: rawRows.map((row) => {
        const r = (row ?? {}) as Record<string, unknown>;
        return {
          platform: typeof r.platform === "string" ? r.platform : "",
          handle: typeof r.handle === "string" ? r.handle : "",
          displayName: r.displayName as string | null | undefined,
          pageUrl: r.pageUrl as string | null | undefined,
          regionId: r.regionId as string | null | undefined,
          category: r.category as string | null | undefined,
        };
      }),
    },
    existingHandles,
  });

  if (!prepared.ok) {
    return NextResponse.json({ error: prepared.error }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    rows: prepared.rows,
    errorCount: prepared.errorCount,
    duplicateCount: prepared.duplicateCount,
  });
}
