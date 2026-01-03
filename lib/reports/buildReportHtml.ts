// lib/reports/buildReportHtml.ts
import type { ReportData } from "@/lib/reports/getCycleReportData";

function esc(s: any) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtNum(n: number) {
  return Number(n || 0).toLocaleString("en-US");
}

function sparkline(values: number[], w = 520, h = 80) {
  const max = Math.max(1, ...values);
  const min = Math.min(...values);
  const span = Math.max(1, max - min);

  const pad = 6;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  const pts = values.map((v, i) => {
    const x = pad + (values.length === 1 ? innerW / 2 : (i / (values.length - 1)) * innerW);
    const y = pad + (1 - (v - min) / span) * innerH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return `
    <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Sessions trend">
      <rect x="0" y="0" width="${w}" height="${h}" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.10)"/>
      <polyline
        fill="none"
        stroke="rgba(255,255,255,0.85)"
        stroke-width="2"
        points="${pts.join(" ")}"
      />
    </svg>
  `;
}

export function buildReportHtml(data: ReportData) {
  const snap = data.analytics;

  const sessionsSeries = snap?.byDay?.map((d) => d.sessions) ?? [];
  const usersSeries = snap?.byDay?.map((d) => d.users) ?? [];

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; padding: 32px; color: #fff; background: #0b0d10; }
          h1 { margin: 0 0 6px 0; font-size: 28px; }
          .sub { opacity: .75; margin-bottom: 22px; }
          .card { border: 1px solid rgba(255,255,255,.10); border-radius: 16px; padding: 18px; margin-top: 16px; background: rgba(255,255,255,.03); }
          .row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-top: 10px; }
          .metric { border: 1px solid rgba(255,255,255,.10); border-radius: 12px; padding: 12px; background: rgba(255,255,255,.02); }
          .k { font-size: 12px; opacity: .7; }
          .v { font-size: 20px; font-weight: 800; margin-top: 4px; }
          .group { margin-top: 16px; }
          ul { margin: 8px 0 0 0; padding-left: 18px; }
          li { margin: 4px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th, td { padding: 8px 10px; border-bottom: 1px solid rgba(255,255,255,.08); font-size: 13px; }
          th { text-align: left; opacity: .7; font-weight: 700; }
          .right { text-align: right; }
          a { color: #b7d7ff; }
        </style>
      </head>
      <body>
        <h1>${esc(data.project.display_name)}</h1>
        <div class="sub">
          ${esc(data.cycle.period_start)} → ${esc(data.cycle.period_end)} (period end is exclusive)
        </div>

        <div class="card">
          <div style="font-weight:900; font-size:16px;">Work completed</div>
          ${data.workGroups
            .map(
              (g) => `
            <div class="group">
              <div style="font-weight:800; margin-bottom:6px;">${esc(g.groupName)}</div>
              <ul>
                ${g.items
                  .map(
                    (i) => `
                  <li>
                    ${esc(i.label)} (${esc(i.quantity)})
                    ${
                      i.links?.length
                        ? `<ul>${i.links
                            .slice(0, 10)
                            .map((l) => `<li><a href="${esc(l.url)}">${esc(l.label)}</a></li>`)
                            .join("")}</ul>`
                        : ""
                    }
                  </li>
                `
                  )
                  .join("")}
              </ul>
            </div>
          `
            )
            .join("")}
        </div>

        <div class="card">
          <div style="font-weight:900; font-size:16px;">Traffic snapshot</div>
          ${
            !snap
              ? `<div style="opacity:.7; margin-top:10px;">No GA4 property connected for this company (or snapshot failed).</div>`
              : `
            <div class="sub" style="margin: 6px 0 0 0;">
              ${esc(snap.startDate)} → ${esc(snap.endDate)}
            </div>

            <div class="row">
              <div class="metric"><div class="k">Sessions</div><div class="v">${fmtNum(snap.totals.sessions)}</div></div>
              <div class="metric"><div class="k">Users</div><div class="v">${fmtNum(snap.totals.users)}</div></div>
              <div class="metric"><div class="k">Pageviews</div><div class="v">${fmtNum(snap.totals.pageviews)}</div></div>
            </div>

            <div style="margin-top: 12px;">
              <div class="k" style="margin-bottom:6px;">Sessions trend</div>
              ${sparkline(sessionsSeries.length ? sessionsSeries : [0])}
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 14px;">
              <div>
                <div style="font-weight:800;">Top pages</div>
                <table>
                  <thead><tr><th>Path</th><th class="right">Views</th></tr></thead>
                  <tbody>
                    ${(snap.topPages ?? [])
                      .map((r) => `<tr><td>${esc(r.path)}</td><td class="right">${fmtNum(r.views)}</td></tr>`)
                      .join("")}
                  </tbody>
                </table>
              </div>

              <div>
                <div style="font-weight:800;">Channels</div>
                <table>
                  <thead><tr><th>Channel</th><th class="right">Sessions</th></tr></thead>
                  <tbody>
                    ${(snap.channels ?? [])
                      .map((r) => `<tr><td>${esc(r.channel)}</td><td class="right">${fmtNum(r.sessions)}</td></tr>`)
                      .join("")}
                  </tbody>
                </table>
              </div>
            </div>
          `
          }
        </div>

      </body>
    </html>
  `;
}
