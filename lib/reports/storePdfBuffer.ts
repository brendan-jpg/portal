// lib/reports/storePdfBuffer.ts
import { supabaseServer } from "@/lib/supabase/server";
import { nanoid } from "nanoid";

type StorePdfBufferInput = {
  companyId: string;
  projectId: string;
  cycleId: string;
  buffer: Buffer;

  /** optional: override filename shown in company_files */
  filename?: string;

  /** optional: who generated it */
  actorUserId?: string | null;
};

export async function storePdfBuffer({
  companyId,
  projectId,
  cycleId,
  buffer,
  filename,
  actorUserId = null,
}: StorePdfBufferInput) {
  const supabase = supabaseServer();

  // Storage bucket you already use for reports
  const bucket = "company";

  // Stable-ish filename + unique suffix
  const fileName = (filename?.trim() || `report-${cycleId}.pdf`).replace(/[/\\]/g, "-");
  const unique = nanoid(10);

  // Put projectId/cycleId into the path since company_files no longer has project_id
  const path = `reports/${companyId}/${projectId}/${cycleId}/${unique}-${fileName}`;

  // 1) Upload to storage
  const { error: uploadError } = await (await supabase).storage
    .from(bucket)
    .upload(path, buffer, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) throw new Error(uploadError.message);

  // 2) Insert into company_files (✅ matches your current schema)
  const { data: fileRow, error: fileError } = await (await supabase)
    .from("company_files")
    .insert({
      company_id: companyId,
      bucket,
      path,
      filename: fileName,
      mime: "application/pdf",
      size_bytes: buffer.byteLength,
      kind: "report_pdf",
      created_by: actorUserId,
    })
    .select("*")
    .single();

  if (fileError) throw new Error(fileError.message);

  return fileRow;
}
