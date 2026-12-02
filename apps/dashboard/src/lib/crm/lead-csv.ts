import { isLeadStatus, type LeadStatus } from "./lead-status";

export type CsvLeadRow = {
  full_name?: string;
  email?: string;
  phone?: string;
  source?: string;
  status?: LeadStatus;
  notes?: string;
  next_action?: string;
};

export type CsvParseResult = {
  rows: CsvLeadRow[];
  errors: { line: number; message: string }[];
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const FORMULA_RE = /^[=+\-@]/;

/** Prevent spreadsheet formula injection on export/import cells. */
export function sanitizeCsvCell(value: string): string {
  const trimmed = value.replace(/\r?\n/g, " ").trim();
  if (FORMULA_RE.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

export function escapeCsvField(value: string): string {
  const safe = sanitizeCsvCell(value);
  if (/[",\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

const HEADER_MAP: Record<string, keyof CsvLeadRow> = {
  full_name: "full_name",
  name: "full_name",
  email: "email",
  phone: "phone",
  source: "source",
  status: "status",
  stage: "status",
  notes: "notes",
  next_action: "next_action",
  "next action": "next_action",
};

export function parseLeadCsv(text: string): CsvParseResult {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { rows: [], errors: [{ line: 0, message: "CSV is empty" }] };
  }

  const headers = splitCsvLine(lines[0]!).map((h) => h.trim().toLowerCase());
  const mapped = headers.map((h) => HEADER_MAP[h] ?? null);
  if (!mapped.some(Boolean)) {
    return {
      rows: [],
      errors: [{ line: 1, message: "No recognized headers (need name/email/status…)" }],
    };
  }

  const rows: CsvLeadRow[] = [];
  const errors: CsvParseResult["errors"] = [];
  const seenEmails = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]!);
    const row: CsvLeadRow = {};
    mapped.forEach((key, idx) => {
      if (!key) return;
      const raw = sanitizeCsvCell(cols[idx] ?? "").replace(/^'/, "");
      if (!raw) return;
      if (key === "status") {
        const status = raw.toLowerCase();
        if (!isLeadStatus(status)) {
          errors.push({ line: i + 1, message: `Invalid status "${raw}"` });
          return;
        }
        row.status = status;
      } else {
        row[key] = raw;
      }
    });

    if (!row.full_name && !row.email) {
      errors.push({ line: i + 1, message: "Row needs name or email" });
      continue;
    }
    if (row.email) {
      if (!EMAIL_RE.test(row.email)) {
        errors.push({ line: i + 1, message: `Invalid email "${row.email}"` });
        continue;
      }
      const emailKey = row.email.toLowerCase();
      if (seenEmails.has(emailKey)) {
        errors.push({ line: i + 1, message: `Duplicate email in file: ${row.email}` });
        continue;
      }
      seenEmails.add(emailKey);
      row.email = emailKey;
    }
    rows.push(row);
  }

  return { rows, errors };
}

export const LEAD_CSV_HEADERS = [
  "full_name",
  "email",
  "phone",
  "source",
  "status",
  "notes",
  "next_action",
] as const;

/** Header-only template for import UX (no fake customer rows). */
export function leadCsvTemplate(): string {
  return `${LEAD_CSV_HEADERS.join(",")}\n`;
}

export function leadsToCsv(
  rows: Array<{
    full_name: string | null;
    email: string | null;
    phone: string | null;
    source: string | null;
    status: string;
    notes: string | null;
    next_action: string | null;
  }>,
): string {
  const lines = [LEAD_CSV_HEADERS.join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.full_name ?? "",
        row.email ?? "",
        row.phone ?? "",
        row.source ?? "",
        row.status,
        row.notes ?? "",
        row.next_action ?? "",
      ]
        .map((v) => escapeCsvField(String(v)))
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}
