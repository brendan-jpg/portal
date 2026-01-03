// lib/reports/generateReportPdf.ts
import { supabaseServer } from "@/lib/supabase/server";
import { renderHtmlToPdfBuffer } from "@/lib/pdf/renderProposalPdf";
import { getCycleReportData } from "@/lib/reports/getCycleReportData";
import { buildReportHtml } from "@/lib/reports/buildReportHtml";

/**
 * NOTE:
 * - This is server-only code (Node runtime). Do not import from client components.
 * - It generates a PDF for a given cycle, uploads it to Supabase Storage (company bucket),
 *   inserts a company_files row, and upserts a reports row pointing to the file.
 */

type CompanyFileRow = {
  id: string;
  company_id: string;
  project_id: string | null;
  bucket: string;
  path: string;
  kind: string | null;
  mime_type: string | null;
  created_at: string;
};

function s(v: string | null | undefined) {
  return (v ?? "").trim();
}

function safeFileName(v: string) {
  // keep simple + filesystem-safe
  return s(v)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function isoStamp() {
  // YYYYMMDD-HHMMSS (UTC) stable for filenames
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "-" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds())
  );
}

/**
 * Generate & store a report PDF for the given cycle id.
 * Returns the created company_files row (the PDF file record).
 */
export async function generateReportPdf(cycleId: string): Promise<CompanyFileRow> {
  const supabase = supabaseServer();

  // 1) Fetch everything needed to render the report
  const data = await getCycleReportData(cycleId);

  // 2) Build HTML
  const html = buildReportHtml(data);

  // 3) Render PDF buffer (Puppeteer)
  const pdfBuffer = await renderHtmlToPdfBuffer(html);

  // 4) Upload to Storage (company bucket) + create company_files row
  const projectSlug = safeFileName(data.project.display_name || "project");
  const fileName = `report-${projectSlug}-cycle-${data.cycle.cycle_index ?? "x"}-${isoStamp()}.pdf`;
  const path = `${data.company.id}/reports/${fileName}`;

  // Supabase Storage upload expects Blob/ArrayBuffer/Uint8Array; Buffer works at runtime but TS can complain.
  const body = new Uint8Array(pdfBuffer);

  const { error: uploadErr } = await (await supabase).storage
    .from("company")
    .upload(path, body, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadErr) throw uploadErr;

  const { data: fileRow, error: fileErr } = await (await supabase)
    .from("company_files")
    .insert({
      company_id: data.company.id,
      project_id: data.project.id,
      bucket: "company",
      path,
      kind: "report_pdf",
      mime_type: "application/pdf",
    })
    .select()
    .single<CompanyFileRow>();

  if (fileErr) throw fileErr;
  if (!fileRow) throw new Error("Failed to create company_files row.");

  // 5) Upsert reports row (one report per cycle)
  // Requires reports.cycle_id to be UNIQUE (recommended).
  const { error: reportErr } = await (await supabase).from("reports").upsert(
    {
      cycle_id: data.cycle.id,
      company_id: data.company.id,
      project_id: data.project.id,
      pdf_file_id: fileRow.id,
    },
    { onConflict: "cycle_id" }
  );

  if (reportErr) throw reportErr;

  return fileRow;
}
