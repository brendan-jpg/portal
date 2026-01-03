// app/api/reports/dry-run/route.ts
export const runtime = "nodejs";

import { getCycleReportData } from "@/lib/reports/getCycleReportData";
import { buildReportHtml } from "@/lib/reports/buildReportHtml";
import { renderHtmlToPdfBuffer } from "@/lib/pdf/renderProposalPdf";

function safeFileName(v: string) {
  return String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function jsonError(err: unknown, status = 500) {
  const message =
    err instanceof Error
      ? `${err.message}\n${err.stack ?? ""}`
      : typeof err === "string"
      ? err
      : JSON.stringify(err);

  console.error("[reports/dry-run]", message);

  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}


async function runDry(cycleId: string, mode: "html" | "pdf") {
  // 1) Load report data
  const data = await getCycleReportData(cycleId);

  // 2) Build HTML
  const html = buildReportHtml(data);

  if (mode === "html") {
    return new Response(html, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  // 3) Render PDF (no upload, no DB writes)
  const pdfBuffer = await renderHtmlToPdfBuffer(html);

  const projectSlug = safeFileName(data.project.display_name || "project");
  const fileName = `report-${projectSlug}-cycle-${data.cycle.cycle_index ?? "x"}.pdf`;

  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${fileName}"`,
      "cache-control": "no-store",
    },
  });
}

/**
 * Dry run report generation:
 * - GET  /api/reports/dry-run?cycleId=...&mode=html|pdf   (easy browser test)
 * - POST JSON: { cycleId: string, mode?: "html" | "pdf" } (Postman/JS test)
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const cycleId = url.searchParams.get("cycleId") ?? "";
    const mode = (url.searchParams.get("mode") as "html" | "pdf" | null) ?? "html";

    if (!cycleId) return jsonError("Missing cycleId", 400);
    return await runDry(cycleId, mode);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({} as any));
    const cycleId = (body?.cycleId as string | undefined) ?? "";
    const mode = ((body?.mode as "html" | "pdf" | undefined) ?? "html") as
      | "html"
      | "pdf";

    if (!cycleId) return jsonError("Missing cycleId", 400);
    return await runDry(cycleId, mode);
  } catch (err) {
    return jsonError(err);
  }
}
