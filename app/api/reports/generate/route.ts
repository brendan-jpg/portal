// app/api/reports/generate-pdf/route.ts
export const runtime = "nodejs";

import { generateReportPdf } from "@/lib/reports/generateReportPdf";

function jsonError(err: unknown, status = 500) {
  const message =
    err instanceof Error
      ? err.message
      : typeof err === "string"
      ? err
      : "Unknown error";

  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({} as any));
    const cycleId = body?.cycleId as string | undefined;

    if (!cycleId) return jsonError("Missing cycleId", 400);

    const fileRow = await generateReportPdf(cycleId);

    return new Response(JSON.stringify({ ok: true, fileId: fileRow.id }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  } catch (err) {
    return jsonError(err);
  }
}
