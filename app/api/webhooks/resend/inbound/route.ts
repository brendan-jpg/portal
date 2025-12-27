// app/api/webhooks/resend/inbound/route.ts
import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { adminUpsertInboundForLead } from "@/lib/leads/actions";

export const runtime = "nodejs";

/* ======================
   helpers
====================== */

function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function cleanMessageId(v: any): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  if (s.startsWith("<") && s.endsWith(">")) return s;
  const m = s.match(/<[^>]+>/);
  return m ? m[0] : `<${s}>`;
}

function parseReferencesHeader(v: any): string[] | null {
  if (v == null) return null;

  if (Array.isArray(v)) {
    const out = v.map(cleanMessageId).filter(Boolean) as string[];
    return out.length ? out : null;
  }

  const s = String(v).trim();
  if (!s) return null;

  const matches = s.match(/<[^>]+>/g);
  if (matches?.length) return matches;

  const parts = s
    .split(/\s+/)
    .map(cleanMessageId)
    .filter(Boolean) as string[];

  return parts.length ? parts : null;
}

function parseFromField(v: any): { email: string | null; name: string | null } {
  if (!v) return { email: null, name: null };

  // object shape
  if (typeof v === "object") {
    const email = v.email ? String(v.email).trim() : "";
    const name = v.name ? String(v.name).trim() : "";
    return { email: email || null, name: name || null };
  }

  const s = String(v).trim();

  // "Name <email@domain.com>"
  const m = s.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (m) {
    return {
      name: m[1]?.trim() || null,
      email: m[2]?.trim() || null,
    };
  }

  // "email@domain.com"
  if (s.includes("@")) return { email: s, name: null };

  return { email: null, name: null };
}

/* ======================
   webhook verification
====================== */

function verifyResendWebhook(rawBody: string, req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) throw new Error("Missing RESEND_WEBHOOK_SECRET");

  const svix_id = req.headers.get("svix-id");
  const svix_timestamp = req.headers.get("svix-timestamp");
  const svix_signature = req.headers.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    throw new Error("Missing Svix signature headers");
  }

  const wh = new Webhook(secret);

  return wh.verify(rawBody, {
    "svix-id": svix_id,
    "svix-timestamp": svix_timestamp,
    "svix-signature": svix_signature,
  }) as any;
}

/* ======================
   route
====================== */

export async function POST(req: Request) {
  const raw = await req.text();

  try {
    verifyResendWebhook(raw, req);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Invalid webhook signature" },
      { status: 401 }
    );
  }

  let event: any;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad JSON" }, { status: 400 });
  }

  // We only care about received events
  if (event?.type && event.type !== "email.received") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const data = event?.data;
  if (!data) {
    return NextResponse.json({ error: "Missing event data" }, { status: 400 });
  }

  // 🔥 Resend receiving API key is event.data.email_id
  const email_id = String(data.email_id ?? "");
  if (isBlank(email_id)) {
    return NextResponse.json(
      { error: "Missing email_id (required for receiving API)" },
      { status: 400 }
    );
  }

  const provider_message_id = email_id;

  const parsedFrom = parseFromField(data.from ?? null);
  const from_email = parsedFrom.email ? String(parsedFrom.email).trim() : "";
  const from_name = parsedFrom.name ? String(parsedFrom.name).trim() : null;

  if (isBlank(from_email) || !from_email.includes("@")) {
    return NextResponse.json({ error: "Missing/invalid from email" }, { status: 400 });
  }

  // data.to is usually array of strings; keep it simple
  let to_email: string | null = null;
  if (Array.isArray(data.to)) {
    const first = data.to[0];
    to_email =
      typeof first === "string"
        ? first
        : first?.email
        ? String(first.email)
        : null;
  } else if (typeof data.to === "string") {
    to_email = data.to;
  } else if (data.to?.email) {
    to_email = String(data.to.email);
  }

  const subject = (data.subject ?? null) as string | null;

  // Bodies are missing in webhook by design
  const text: string | null = null;
  const html: string | null = null;

  const headers = data.headers ?? {};

  const message_id = cleanMessageId(
    data.message_id ??
      headers["message-id"] ??
      headers["Message-ID"] ??
      null
  );

  const in_reply_to = cleanMessageId(
    headers["in-reply-to"] ?? headers["In-Reply-To"] ?? null
  );

  const reference_ids = parseReferencesHeader(
    headers["references"] ?? headers["References"] ?? null
  );

  const occurred_at =
    data.created_at ?? event.created_at ?? new Date().toISOString();

  try {
    await adminUpsertInboundForLead({
      from_email,
      from_name,
      to_email,
      subject,
      occurred_at,
      message_id,
      in_reply_to,
      reference_ids,
      provider_message_id,
    });

    return NextResponse.json({ ok: true, email_id });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Webhook error" },
      { status: 500 }
    );
  }
}
