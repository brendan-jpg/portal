import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

/* ===== Global CSS buckets ===== */

import "../styles/globals-1.css";
import "../styles/inputs-1.css";
import "../styles/buttons-1.css";
import "../styles/data-1.css";
import "../styles/cards-1.css";
import "../styles/modules-1.css";
import "../styles/sidebar-1.css";
import "../styles/pages-1.css";
import "../styles/singles-1.css";
import "../styles/filters-1.css";
import "../styles/analytics-1.css";
import "../styles/deals-1.css";
import "../styles/companies-1.css";
import "../styles/contacts-1.css";
import "../styles/projects-1.css";
import "../styles/tasks-2.css";
import "../styles/team-1.css";
import "../styles/payroll-1.css";
import "../styles/revenue-1.css";
import "../styles/proposals-1.css";
import "../styles/leads-1.css";
import "../styles/toolbar-1.css";
import "../styles/settings-1.css";
import "../styles/profile-1.css";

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
