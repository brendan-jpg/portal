// app/api/reports/upload-pdf/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const supabase = await supabaseServer();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const companyId = formData.get("companyId") as string;
    const projectId = formData.get("projectId") as string;
    const cycleId = formData.get("cycleId") as string;

    if (!file || !companyId || !projectId || !cycleId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate file type
    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Only PDF files are allowed" },
        { status: 400 }
      );
    }

    // Validate file size (e.g., max 50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File size exceeds 50MB limit" },
        { status: 400 }
      );
    }

    // Generate unique filename
    const timestamp = new Date().toISOString().split("T")[0];
    const uniqueId = crypto.randomUUID().slice(0, 8);
    const filename = `report-${timestamp}-${uniqueId}.pdf`;
    const storagePath = `${companyId}/reports/${filename}`;

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from("company")
      .upload(storagePath, file, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return NextResponse.json(
        { error: uploadError.message },
        { status: 500 }
      );
    }

    // Create entry in company_files table
    const { data: fileRecord, error: fileError } = await supabase
      .from("company_files")
      .insert({
        company_id: companyId,
        bucket: "company",
        path: storagePath,
        filename: file.name,
        mime: "application/pdf",
        size_bytes: file.size,
        kind: "report_pdf",
        created_by: user.id,
      })
      .select("id")
      .single();

    if (fileError) {
      console.error("Database error:", fileError);
      // Cleanup uploaded file
      await supabase.storage.from("company").remove([storagePath]);
      return NextResponse.json({ error: fileError.message }, { status: 500 });
    }

    // Update or create report record
    const { error: reportError } = await supabase.from("reports").upsert(
      {
        cycle_id: cycleId,
        company_id: companyId,
        project_id: projectId,
        pdf_file_id: fileRecord.id,
      },
      {
        onConflict: "cycle_id",
      }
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
      { error: error?.message || "Upload failed" },
      { status: 500 }
    );
  }
}