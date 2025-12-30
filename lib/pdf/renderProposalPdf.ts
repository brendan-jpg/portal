"use server";

import puppeteerCore from "puppeteer-core";
import chromium from "@sparticuz/chromium-min";

export async function renderHtmlToPdfBuffer(html: string): Promise<Buffer> {
  const isVercel = Boolean(process.env.VERCEL || process.env.AWS_REGION);
  const isProd = process.env.NODE_ENV === "production";

  // Prod serverless (Vercel): puppeteer-core + chromium-min
  if (isProd && isVercel) {
    const browser = await puppeteerCore.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });

    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "networkidle0" });

      const pdf = await page.pdf({
        format: "Letter",
        printBackground: true,
        margin: { top: "0.5in", right: "0.5in", bottom: "0.5in", left: "0.5in" },
      });

      return Buffer.from(pdf);
    } finally {
      await browser.close();
    }
  }

  // Local dev: use full puppeteer (bundled Chromium)
  const puppeteer = await import("puppeteer");
  const browser = await puppeteer.launch({ headless: true });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    const pdf = await page.pdf({
      format: "Letter",
      printBackground: true,
      margin: { top: "0.5in", right: "0.5in", bottom: "0.5in", left: "0.5in" },
    });

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
