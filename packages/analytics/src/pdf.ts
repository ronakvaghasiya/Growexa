import type { ReportSnapshot } from "./types";

export type PdfExportResult = {
  filename: string;
  contentType: "application/pdf";
  /** Minimal valid-ish PDF bytes as base64 — totals from snapshot only */
  bodyBase64: string;
  pageCount: number;
  sourceLabels: string[];
};

function escapePdfText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

/**
 * Generate a downloadable single-page PDF from an authorized report snapshot.
 * No invented totals — only metrics present on the snapshot.
 */
export function exportReportPdf(snapshot: ReportSnapshot, authorizedOrgId: string): PdfExportResult {
  if (snapshot.organizationId !== authorizedOrgId) {
    throw new Error("cross_tenant_denied");
  }

  const lines = [
    `Growexa report ${snapshot.periodKey}`,
    `Org ${snapshot.organizationId}`,
    `Generated ${snapshot.generatedAt}`,
    `TZ ${snapshot.timezone}`,
    `Sources: ${snapshot.sourceLabels.join(", ") || "none"}`,
    "",
    ...snapshot.metrics.map(
      (m) =>
        `${m.key}: ${m.value == null ? "n/a" : String(m.value)} (${m.provenance}/${m.source})`,
    ),
  ];

  const content = lines.map((l, i) => `BT /F1 10 Tf 50 ${750 - i * 14} Td (${escapePdfText(l)}) Tj ET`).join("\n");
  const stream = content;
  const pdf = `%PDF-1.4
1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj
2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj
3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources<< /Font<< /F1 5 0 R >> >> >>endobj
4 0 obj<< /Length ${stream.length} >>stream
${stream}
endstream
endobj
5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj
xref
0 6
0000000000 65535 f 
trailer<< /Size 6 /Root 1 0 R >>
startxref
0
%%EOF`;

  return {
    filename: `${snapshot.id}.pdf`,
    contentType: "application/pdf",
    bodyBase64: Buffer.from(pdf, "utf8").toString("base64"),
    pageCount: 1,
    sourceLabels: snapshot.sourceLabels,
  };
}
