// lib/reports/generateReportPdf.ts
import { supabaseServer } from "@/lib/supabase/server";
import { renderHtmlToPdfBuffer } from "@/lib/pdf/renderProposalPdf";
import { getCycleReportData } from "@/lib/reports/getCycleReportData";
import { buildReportHtml } from "@/lib/reports/buildReportHtml";

/**
 * Server-only (Node runtime).
 *
 * Generates a PDF for a given cycle based on project deliverables (not tasks),
 * uploads it to Supabase Storage, inserts a company_files row, 
 * and upserts a reports row pointing to the file.
 */

type CompanyFileRow = {
  id: string;
  company_id: string;
  bucket: string;
  path: string;
  filename: string;
  mime: string | null;
  size_bytes: number | null;
  kind: string;
  created_by: string | null;
  created_at: string;
};

function s(v: unknown) {
  return (v ?? "").toString().trim();
}

function safeFileName(v: string) {
  return s(v)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function isoStampUtc() {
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

export async function generateReportPdf(
  cycleId: string,
  opts?: { actorUserId?: string | null }
): Promise<CompanyFileRow> {
  const supabase = supabaseServer();

  // 1) Get report data (deliverables-based)
  const data = await getCycleReportData(cycleId);

  // 2) Build HTML -> PDF buffer
  const html = buildReportHtml(data);
  const pdfBuffer = await renderHtmlToPdfBuffer(html);

  // 3) Upload PDF to Storage
  const storageBucket = "company";

  const companyId = data.company.id;
  const projectId = data.project.id;

  const baseName = safeFileName(
    `${data.project.display_name || "project"}-cycle-${data.cycle.cycle_index || ""}`
  );

  const fileName = `${baseName || "report"}-${isoStampUtc()}.pdf`;
  const path = `reports/${companyId}/${projectId}/${cycleId}/${fileName}`;

  const { error: uploadErr } = await (await supabase)
    .storage.from(storageBucket)
    .upload(path, pdfBuffer, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadErr) throw uploadErr;

  // 4) Insert company_files row
  const { data: fileRow, error: fileErr } = await (await supabase)
    .from("company_files")
    .insert({
      company_id: companyId,
      bucket: storageBucket,
      path,
      filename: fileName,
      mime: "application/pdf",
      size_bytes: pdfBuffer.byteLength,
      kind: "report_pdf",
      created_by: opts?.actorUserId ?? null,
    })
    .select()
    .single();

  if (fileErr) throw fileErr;

  // 5) Upsert reports row to point to this PDF
  const { error: reportErr } = await (await supabase)
    .from("reports")
    .upsert(
      {
        cycle_id: data.cycle.id,
        company_id: data.company.id,
        project_id: data.project.id,
        pdf_file_id: (fileRow as any).id,
      },
      { onConflict: "cycle_id" }
    );

  if (reportErr) throw reportErr;

  return fileRow as CompanyFileRow;
}