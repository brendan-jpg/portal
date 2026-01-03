// app/api/reports/upload-video/route.ts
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

    // Parse request body
    const body = await request.json();
    const { companyId, projectId, cycleId, videoId } = body;

    if (!companyId || !projectId || !cycleId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Convert video ID to full embed URL
    let videoUrl: string | null = null;
    
    if (videoId) {
      const id = String(videoId).trim();
      if (!id) {
        return NextResponse.json(
          { error: "Invalid video ID" },
          { status: 400 }
        );
      }
      
      // ✅ Build the embed URL from the ID
      videoUrl = `https://www.loom.com/embed/${id}`;
    }

    // Update or create report with video URL
    const { error: reportError } = await supabase.from("reports").upsert(
      {
        cycle_id: cycleId,
        company_id: companyId,
        project_id: projectId,
        video_url: videoUrl, // Store as embed URL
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
      videoUrl,
    });
  } catch (error: any) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to save video" },
      { status: 500 }
    );
  }
}