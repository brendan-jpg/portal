"use server";

import { resend } from "./resend";

export async function sendTestEmail() {
  await resend.emails.send({
    from: "Peak Portal <onboarding@resend.dev>",
    to: ["brendan@peakmarketingidaho.com"],
    subject: "Resend test email",
    html: `
      <h2>It works 🎉</h2>
      <p>This email was sent from Peak Portal using Resend.</p>
    `,
  });
}
