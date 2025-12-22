import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { adminUpsertInboundForLead } from "@/lib/leads/actions";

export const runtime = "nodejs";

/* ---------- helpers ---------- */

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

/* ---------- webhook verification ---------- */

function verifyResendWebhook(rawBody: string, req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("Missing RESEND_WEBHOOK_SECRET");
  }

  const svix_id = req.headers.get("svix-id");
  const svix_timestamp = req.headers.get("svix-timestamp");
  const svix_signature = req.headers.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    throw new Error("Missing Svix signature headers");
  }

  const wh = new Webhook(secret);

  // Throws if invalid
  return wh.verify(rawBody, {
    "svix-id": svix_id,
    "svix-timestamp": svix_timestamp,
    "svix-signature": svix_signature,
  }) as any;
}

/* ---------- route ---------- */

export async function POST(req: Request) {
  // 1️⃣ Read RAW body (required for signature verification)
  const raw = await req.text();

  // 2️⃣ Verify webhook signature
  try {
    verifyResendWebhook(raw, req);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Invalid webhook signature" },
      { status: 401 }
    );
  }

  // 3️⃣ Parse JSON AFTER verification
  let body: any;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad JSON" }, { status: 400 });
  }

  const data = body.data ?? body.email ?? body;

  const from = data.from ?? data.sender ?? {};
  const from_email = (from.email ?? data.from_email ?? data.from) as string | undefined;
  const from_name = (from.name ?? data.from_name ?? null) as string | null;

  const to_email =
    (data.to?.[0]?.email ?? data.to?.[0] ?? data.to_email ?? data.to ?? null) as
      | string
      | null;

  const subject = (data.subject ?? null) as string | null;

  // NOTE: Resend inbound webhooks usually DO NOT include bodies
  const text = (data.text ?? data.text_body ?? null) as string | null;
  const html = (data.html ?? data.html_body ?? null) as string | null;

  const hdrs = data.headers ?? data.raw?.headers ?? {};
  const message_id = cleanMessageId(
    hdrs["message-id"] ?? hdrs["Message-ID"] ?? data.message_id ?? null
  );

  const in_reply_to = cleanMessageId(
    hdrs["in-reply-to"] ?? hdrs["In-Reply-To"] ?? data.in_reply_to ?? null
  );

  const reference_ids = parseReferencesHeader(
    hdrs["references"] ?? hdrs["References"] ?? data.reference_ids ?? null
  );

  const occurred_at =
    data.date ?? data.received_at ?? data.created_at ?? new Date().toISOString();

  // Resend received-email ID (needed later to fetch body)
  const provider_message_id =
    (data.id ?? body?.data?.id ?? body?.id ?? null) as string | null;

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
      provider_message_id,
    });

    return NextResponse.json({ ok: true, provider_message_id });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Webhook error" },
      { status: 500 }
    );
  }
}
