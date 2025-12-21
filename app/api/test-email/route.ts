import { resend } from "@/lib/email/resend";
import { NextResponse } from "next/server";

export async function GET() {
  await resend.emails.send({
    from: "Peak Portal <onboarding@resend.dev>",
    to: ["brendan@peakmarketingidaho.com"],
    subject: "Resend test email",
    html: "<p>Resend email is working.</p>",
  });

  return NextResponse.json({ ok: true });
}
