import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // server-only
);

type PickedFile = {
  id: string;
  name?: string;
  mimeType?: string;
  url?: string;
};

export async function POST(req: Request) {
  const { files } = (await req.json()) as { files: PickedFile[] };

  if (!Array.isArray(files) || files.length === 0) {
    return NextResponse.json({ ok: false, error: "No files provided" }, { status: 400 });
  }

  // Example table: drive_files
  const rows = files.map((f) => ({
    drive_file_id: f.id,
    name: f.name ?? null,
    mime_type: f.mimeType ?? null,
    drive_url: f.url ?? null,
  }));

  const { error } = await supabase.from("drive_files").insert(rows);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, count: rows.length });
}
