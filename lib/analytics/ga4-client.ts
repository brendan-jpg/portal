import "server-only";
import { BetaAnalyticsDataClient } from "@google-analytics/data";

const clientEmail = process.env.GA4_CLIENT_EMAIL;
let privateKey = process.env.GA4_PRIVATE_KEY;

if (!clientEmail) throw new Error("Missing GA4_CLIENT_EMAIL");
if (!privateKey) throw new Error("Missing GA4_PRIVATE_KEY");

privateKey = privateKey.replace(/\\n/g, "\n");

export const ga4 = new BetaAnalyticsDataClient({
  credentials: {
    client_email: clientEmail,
    private_key: privateKey,
  },
});
