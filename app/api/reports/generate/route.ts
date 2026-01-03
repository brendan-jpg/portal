// app/api/reports/generate/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

import { getCycleReportData } from "@/lib/reports/getCycleReportData";
import { buildReportHtml } from "@/lib/reports/buildReportHtml";
import { renderHtmlToPdfBuffer } from "@/lib/pdf/renderProposalPdf";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const supabase = await supabaseServer();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({} as any));
    const cycleId = body?.cycleId as string | undefined;

    if (!cycleId) {
      return NextResponse.json({ error: "Missing cycleId" }, { status: 400 });
    }

    // Load cycle to get companyId + projectId (so we can insert company_files + reports)
    const { data: cycle, error: cycleErr } = await supabase
      .from("project_cycles")
      .select("id, company_id, project_id, cycle_index, period_start, period_end")
      .eq("id", cycleId)
      .single();

    if (cycleErr || !cycle) {
      return NextResponse.json(
        { error: cycleErr?.message || "Cycle not found" },
        { status: 404 }
      );
    }

    const companyId = cycle.company_id as string;
    const projectId = cycle.project_id as string;

    // 1) Build report data + HTML
    const data = await getCycleReportData(cycleId);
    const html = buildReportHtml(data);

    // 2) Render PDF
    const pdfBuffer = await renderHtmlToPdfBuffer(html);
    const bytes = new Uint8Array(pdfBuffer); // important for fetch/undici types

    // 3) Upload to Storage (match your upload route pattern)
    const timestamp = new Date().toISOString().split("T")[0];
    const uniqueId = crypto.randomUUID().slice(0, 8);
    const filename = `report-${timestamp}-${uniqueId}.pdf`;
    const storagePath = `${companyId}/reports/${filename}`;

    const { error: uploadError } = await supabase.storage
      .from("company")
      .upload(storagePath, bytes, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    // 4) Insert company_files row (use the SAME required columns your upload route uses)
    const { data: fileRecord, error: fileError } = await supabase
      .from("company_files")
      .insert({
        company_id: companyId,
        bucket: "company",
        path: storagePath,
        filename,
        mime: "application/pdf",
        size_bytes: bytes.byteLength,
        kind: "report_pdf",
        created_by: user.id,
      })
      .select("id")
      .single();

    if (fileError) {
      console.error("Database error:", fileError);
      await supabase.storage.from("company").remove([storagePath]);
      return NextResponse.json({ error: fileError.message }, { status: 500 });
    }

    // 5) Upsert reports row for this cycle
    const { error: reportError } = await supabase.from("reports").upsert(
      {
        cycle_id: cycleId,
        company_id: companyId,
        project_id: projectId,
        pdf_file_id: fileRecord.id,
      },
      { onConflict: "cycle_id" }
    );

    if (reportError) {
      console.error("Report update error:", reportError);
      return NextResponse.json({ error: reportError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      fileId: fileRecord.id,
      storagePath,
    });
  } catch (error: any) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: error?.message || "Generate failed" },
      { status: 500 }
    );
  }
}
