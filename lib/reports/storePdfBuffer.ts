import { supabaseServer } from "@/lib/supabase/server";
import { nanoid } from "nanoid";

export async function storePdfBuffer({
  companyId,
  projectId,
  cycleId,
  buffer,
}: {
  companyId: string;
  projectId: string;
  cycleId: string;
  buffer: Buffer;
}) {
  const supabase = supabaseServer();

  const fileName = `report-${cycleId}-${nanoid(6)}.pdf`;
  const path = `${companyId}/reports/${fileName}`;

  const { error: uploadError } = await (await supabase).storage
    .from("company")
    .upload(path, buffer, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data: fileRow, error: fileError } = await (await supabase)
    .from("company_files")
    .insert({
      company_id: companyId,
      project_id: projectId,
      bucket: "company",
      path,
      kind: "report_pdf",
      mime_type: "application/pdf",
    })
    .select()
    .single();

  if (fileError) throw fileError;

  return fileRow;
}
