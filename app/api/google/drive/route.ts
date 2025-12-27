import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { fileId } = await req.json();

  // Use service account or delegated OAuth here
  // Fetch file via Drive API

  return NextResponse.json({ ok: true });
}
