"use server";

export async function renderHtmlToPdfBuffer(html: string): Promise<Buffer> {
  const isVercel = Boolean(process.env.VERCEL || process.env.AWS_REGION);
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd || !isVercel) {
    throw new Error(
      "PDF generation is only available in production/Vercel environment. " +
      "Deploy to Vercel to test this functionality."
    );
  }

  // Production/serverless only: puppeteer-core + sparticuz chromium-min (no system deps required)
  const chromium = (await import("@sparticuz/chromium-min")).default;
  const puppeteer = await import("puppeteer-core");

  const executablePath = await chromium.executablePath(
    "https://github.com/Sparticuz/chromium/releases/download/v131.0.0/chromium-v131.0.0-pack.tar"
  );

  const browser = await puppeteer.launch({
    args: chromium.args,
    executablePath,
    headless: true,
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    const pdf = await page.pdf({
      format: "Letter",
      printBackground: true,
      margin: {
        top: "0.5in",
        right: "0.5in",
        bottom: "0.5in",
        left: "0.5in",
      },
    });

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}