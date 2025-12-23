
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

  return s
    .split(/\s+/)
    .map(cleanMessageId)
    .filter(Boolean) as string[];
}

function parseFromField(v: any): { email: string | null; name: string | null } {
  if (!v) return { email: null, name: null };

  if (typeof v === "object") {
    const email = v.email ? String(v.email).trim() : "";
    const name = v.name ? String(v.name).trim() : "";
    return { email: email || null, name: name || null };
  }

  const s = String(v).trim();

  const m = s.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (m) {
    return {
      name: m[1]?.trim() || null,
      email: m[2]?.trim() || null,
    };
  }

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

  // Only handle received events
  if (event?.type !== "email.received") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const data = event?.data;
  if (!data) {
    return NextResponse.json({ error: "Missing event.data" }, { status: 400 });
  }

  const email_id = String(data.email_id ?? "");
  if (isBlank(email_id)) {
    return NextResponse.json(
      { error: "Missing email_id (required for receiving API)" },
      { status: 400 }
    );
  }

  const parsedFrom = parseFromField(data.from ?? null);
  const from_email = parsedFrom.email;
  const from_name = parsedFrom.name;

  if (isBlank(from_email)) {
    return NextResponse.json({ error: "Missing from email" }, { status: 400 });
  }

  const to_email = (Array.isArray(data.to) ? data.to[0] : data.to) ?? null;
  const subject = (data.subject ?? null) as string | null;

  // Bodies are missing by design; we fetch with receiving.get(email_id)
  const text: string | null = null;
  const html: string | null = null;

  const headers = data.headers ?? {};

  // not used by actions (but keeping parsing here doesn't hurt if you want it later)
  const _message_id = cleanMessageId(data.message_id ?? null);
  const _in_reply_to = cleanMessageId(headers["in-reply-to"] ?? headers["In-Reply-To"] ?? null);
  const _reference_ids = parseReferencesHeader(headers["references"] ?? headers["References"] ?? null);

  const occurred_at = (data.created_at ?? event.created_at ?? new Date().toISOString()) as string;

  try {
    await adminUpsertInboundForLead({
      from_email: String(from_email),
      from_name,
      to_email: to_email ? String(to_email) : null,
      subject,
      text,
      html,
      occurred_at,
      provider_message_id: email_id, // ✅ Resend receiving id
    });

    return NextResponse.json({ ok: true, email_id });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Webhook error" },
      { status: 500 }
    );
  }
}
