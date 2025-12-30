"use server";

export async function renderHtmlToPdfBuffer(html: string): Promise<Buffer> {
  const isVercel = Boolean(process.env.VERCEL || process.env.AWS_REGION);
  const isProd = process.env.NODE_ENV === "production";

  // Production/serverless: puppeteer-core + sparticuz chromium
  if (isProd && isVercel) {
    const chromium = (await import("@sparticuz/chromium")).default;
    const puppeteer = await import("puppeteer-core");

    const executablePath = await chromium.executablePath();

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

  // Local dev OR non-serverless prod: full puppeteer (bundled Chromium)
  const puppeteer = await import("puppeteer");

  const browser = await puppeteer.launch({ headless: true });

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
