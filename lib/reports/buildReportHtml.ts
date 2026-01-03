// lib/reports/buildReportHtml.ts
import type { ReportData } from "@/lib/reports/getCycleReportData";

function escHtml(v: string) {
  return String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fmtRange(start: string, endExclusive: string) {
  // Keep it simple + deterministic (no timezone surprises)
  // Displays raw YYYY-MM-DD values you already store.
  return `${start} – ${endExclusive}`;
}

export function buildReportHtml(data: ReportData) {
  const title = escHtml(data.project.display_name);
  const companyName = escHtml(data.company.name);
  const range = fmtRange(data.cycle.period_start, data.cycle.period_end);

  const groupsHtml =
    data.workGroups.length === 0
      ? `<div class="empty">No work completed in this cycle.</div>`
      : data.workGroups
          .map((g) => {
            const itemsHtml =
              g.items.length === 0
                ? `<div class="muted">No items.</div>`
                : `<ul class="items">
                    ${g.items
                      .map((i) => {
                        const linksHtml =
                          i.links.length === 0
                            ? ""
                            : `<div class="links">
                                ${i.links
                                  .map((l) => {
                                    const url = escHtml(l.url);
                                    const label = escHtml(l.label);
                                    return `<a class="link" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
                                  })
                                  .join("")}
                              </div>`;

                        return `<li class="item">
                          <div class="item__row">
                            <span class="item__label">${escHtml(i.label)}</span>
                            <span class="item__qty">x${i.quantity}</span>
                          </div>
                          ${linksHtml}
                        </li>`;
                      })
                      .join("")}
                  </ul>`;

            return `<section class="group">
              <h2 class="group__title">${escHtml(g.groupName)}</h2>
              ${itemsHtml}
            </section>`;
          })
          .join("");



  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title} — Report</title>
    <style>
      /* Page */
      @page { margin: 18mm; }
      html, body { padding: 0; margin: 0; }
      body {
        font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Inter, Arial, sans-serif;
        color: #111;
        font-size: 12px;
        line-height: 1.45;
      }

      /* Header */
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        border-bottom: 1px solid #e5e5e5;
        padding-bottom: 10px;
        margin-bottom: 14px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .logo {
        width: 34px;
        height: 34px;
        object-fit: contain;
        border-radius: 6px;
        border: 1px solid #e5e5e5;
        background: #fff;
      }
      .logo--placeholder {
        background: #f3f3f3;
      }
      .brand__text {
        min-width: 0;
      }
      .company {
        font-weight: 600;
        font-size: 12px;
        color: #333;
      }
      .project {
        font-weight: 700;
        font-size: 18px;
        margin-top: 2px;
      }
      .meta {
        text-align: right;
        color: #666;
        white-space: nowrap;
      }
      .meta__kicker {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .meta__range {
        font-size: 12px;
        margin-top: 2px;
      }

      /* Sections */
      .section-title {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #666;
        margin: 16px 0 8px;
      }

      .group {
        margin-top: 14px;
        break-inside: avoid;
      }
      .group__title {
        margin: 0 0 6px;
        font-size: 13px;
        font-weight: 700;
      }

      /* Items */
      .items {
        list-style: none;
        padding: 0;
        margin: 0;
        border: 1px solid #ececec;
        border-radius: 10px;
        overflow: hidden;
      }
      .item {
        padding: 10px 12px;
        border-top: 1px solid #efefef;
      }
      .item:first-child {
        border-top: none;
      }
      .item__row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
      }
      .item__label {
        font-weight: 600;
        color: #111;
      }
      .item__qty {
        color: #666;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      /* Links */
      .links {
        margin-top: 6px;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .link {
        display: inline-block;
        border: 1px solid #e6e6e6;
        border-radius: 999px;
        padding: 3px 8px;
        font-size: 11px;
        color: #0b57d0;
        text-decoration: none;
      }

      /* Empty */
      .empty {
        border: 1px dashed #ddd;
        border-radius: 12px;
        padding: 14px;
        color: #666;
      }
      .muted { color: #777; }
    </style>
  </head>

  <body>
    <div class="header">
      <div class="brand">

        <div class="brand__text">
          <div class="company">${companyName}</div>
          <div class="project">${title}</div>
        </div>
      </div>

      <div class="meta">
        <div class="meta__kicker">Reporting Period</div>
        <div class="meta__range">${escHtml(range)}</div>
      </div>
    </div>

    <div class="section-title">Work completed</div>
    ${groupsHtml}
  </body>
</html>`;
}
