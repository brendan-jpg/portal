// lib/reports/pdf-upload.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";

export type UploadReportPdfInput = {
  companyId: string;
  projectId: string;
  cycleId: string;
  file: File; // This will be the PDF file from the upload
};

/**
 * Upload a PDF report to storage and link it to a report cycle
 */
export async function uploadReportPdf(input: UploadReportPdfInput) {
  const supabase = await supabaseServer();

  // 1. Generate unique filename
  const timestamp = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  const uniqueId = crypto.randomUUID().slice(0, 8);
  const filename = `report-${timestamp}-${uniqueId}.pdf`;
  const storagePath = `${input.companyId}/reports/${filename}`;

  // 2. Upload to Supabase Storage
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from("company")
    .upload(storagePath, input.file, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) throw new Error(uploadError.message);

  // 3. Create entry in company_files table
  const { data: fileRecord, error: fileError } = await supabase
    .from("company_files")
    .insert({
      company_id: input.companyId,
      bucket: "company",
      path: storagePath,
      filename: input.file.name,
      mime: "application/pdf",
      size_bytes: input.file.size,
      kind: "report_pdf",
      created_by: (await supabase.auth.getUser()).data.user?.id,
    })
    .select("id")
    .single();

  if (fileError) throw new Error(fileError.message);

  // 4. Update the reports table to link this PDF
  const { error: reportError } = await supabase
    .from("reports")
    .upsert(
      {
        cycle_id: input.cycleId,
        company_id: input.companyId,
        project_id: input.projectId,
        pdf_file_id: fileRecord.id,
      },
      {
        onConflict: "cycle_id", // assumes you have unique constraint on cycle_id
      }
    );

  if (reportError) throw new Error(reportError.message);

  return {
    fileId: fileRecord.id,
    storagePath,
  };
}

/**
 * Get the public URL for a report PDF
 */
export async function getReportPdfUrl(fileId: string): Promise<string | null> {
  const supabase = await supabaseServer();

  // Get file metadata
  const { data: file, error } = await supabase
    .from("company_files")
    .select("bucket, path")
    .eq("id", fileId)
    .single();

  if (error || !file) return null;

  // Get public URL
  const { data } = supabase.storage.from(file.bucket).getPublicUrl(file.path);

  return data.publicUrl;
}

/**
 * Delete a report PDF (cleanup)
 */
export async function deleteReportPdf(fileId: string) {
  const supabase = await supabaseServer();

  // Get file info
  const { data: file, error: fetchError } = await supabase
    .from("company_files")
    .select("bucket, path")
    .eq("id", fileId)
    .single();

  if (fetchError || !file) throw new Error("File not found");

  // Delete from storage
  const { error: storageError } = await supabase.storage
    .from(file.bucket)
    .remove([file.path]);

  if (storageError) throw new Error(storageError.message);

  // Delete from company_files table
  const { error: dbError } = await supabase
    .from("company_files")
    .delete()
    .eq("id", fileId);

  if (dbError) throw new Error(dbError.message);

  return { success: true };
}