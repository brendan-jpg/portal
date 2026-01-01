import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

/* ===== Global CSS buckets ===== */

import "../styles/globals.css";
import "../styles/inputs.css";
import "../styles/buttons.css";
import "../styles/data.css";
import "../styles/cards.css";
import "../styles/modules.css";
import "../styles/sidebar.css";
import "../styles/pages.css";
import "../styles/singles.css";
import "../styles/filters.css";
import "../styles/analytics.css";
import "../styles/deals.css";
import "../styles/companies.css";
import "../styles/contacts.css";
import "../styles/projects.css";
import "../styles/tasks.css";
import "../styles/team.css";
import "../styles/payroll.css";
import "../styles/revenue.css";
import "../styles/proposals.css";
import "../styles/leads.css";
import "../styles/toolbar.css";
import "../styles/settings.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Peak Portal",
  description: "Internal operations & deal management",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}

<script
  dangerouslySetInnerHTML={{
    __html: `
      (function () {
        const saved = localStorage.getItem("theme");
        if (saved) {
          document.documentElement.setAttribute("data-theme", saved);
        }
      })();
    `,
  }}
/>
