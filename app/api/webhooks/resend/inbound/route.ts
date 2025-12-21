import { NextResponse } from "next/server";
import { adminUpsertInboundForLead } from "@/lib/leads/actions";

export const runtime = "nodejs"; // important for some crypto libs if you add signature verification

function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function cleanMessageId(v: any): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  if (s.startsWith("<") && s.endsWith(">")) return s;
  const m = s.match(/<[^>]+>/);
  if (m) return m[0];
  return `<${s}>`;
}

function parseReferencesHeader(v: any): string[] | null {
  if (v == null) return null;
  if (Array.isArray(v)) return v.map(cleanMessageId).filter(Boolean) as string[];

  const s = String(v).trim();
  if (!s) return null;

  const matches = s.match(/<[^>]+>/g);
  if (matches?.length) return matches;

  return s.split(/\s+/).map(cleanMessageId).filter(Boolean) as string[];
}

export async function POST(req: Request) {
  // --- Minimal verification: shared secret header ---
  // Set this in Resend webhook settings (if supported) OR front it with your own gateway.
  // If you do this, set:
  // RESEND_WEBHOOK_SECRET="some-long-random"
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (secret) {
    const got = req.headers.get("x-webhook-secret");
    if (got !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  // If you later use Svix verification, you’ll need the RAW body:
  // const raw = await req.text();

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Bad JSON" }, { status: 400 });

  /**
   * Resend inbound payload shapes can vary depending on their receiving/webhook configuration.
   * We defensively read common locations:
   * - body.data.*
   * - body.email.*
   * - body.*
   */
  const data = body.data ?? body.email ?? body;

  const from = data.from ?? data.sender ?? {};
  const from_email = (from.email ?? data.from_email ?? data.from) as string | undefined;
  const from_name = (from.name ?? data.from_name ?? null) as string | null;

  const to_email = (data.to?.[0]?.email ?? data.to_email ?? data.to ?? null) as string | null;

  const subject = (data.subject ?? null) as string | null;
  const text = (data.text ?? data.text_body ?? null) as string | null;
  const html = (data.html ?? data.html_body ?? null) as string | null;

  // headers might be under data.headers or data.raw.headers, etc.
  const headers = data.headers ?? data.raw?.headers ?? {};
  const message_id =
    cleanMessageId(headers["message-id"] ?? headers["Message-ID"] ?? data.message_id ?? null);

  const in_reply_to =
    cleanMessageId(headers["in-reply-to"] ?? headers["In-Reply-To"] ?? data.in_reply_to ?? null);

  const reference_ids =
    parseReferencesHeader(headers["references"] ?? headers["References"] ?? data.reference_ids ?? null);

  const occurred_at =
    data.date ?? data.received_at ?? data.created_at ?? new Date().toISOString();

  if (isBlank(from_email)) {
    return NextResponse.json({ error: "Missing from email" }, { status: 400 });
  }

  try {
    await adminUpsertInboundForLead({
      from_email: String(from_email),
      from_name,
      to_email,
      subject,
      text,
      html,
      occurred_at,
      message_id,
      in_reply_to,
      reference_ids,
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Webhook error" },
      { status: 500 }
    );
  }
}
