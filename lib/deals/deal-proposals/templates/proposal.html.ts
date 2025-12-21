export function proposalHtmlTemplate(data: {
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  companyName: string;
  website: string;
  service: string;
  budget: string;

  // legacy (keep)
  month1Items?: string[];
  month2Overview?: string;
  tasks?: { qty: string; label: string }[];

  // ✅ new (preferred)
  phases?: {
    title: string; // "Month 1", "Month 2", "Month 3+"
    groups: {
      title: string; // "Setup", "Management", "Reporting"
      items: { qty: string; label: string; notes?: string }[];
    }[];
  }[];

  terms: string;
  authorization: string;
  founderSignatureUrl?: string;
  founderSignedDate?: string;
  clientSignatureDataUrl?: string;
}) {
  function esc(v: any) {
    return String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  const phasesRaw = Array.isArray(data.phases) ? data.phases : null;

  // Back-compat: if phases not provided, render the old structure
  const legacyMonth1Items = Array.isArray(data.month1Items) ? data.month1Items : [];
  const legacyMonth2Overview = data.month2Overview ?? "";
  const legacyTasks = Array.isArray(data.tasks) ? data.tasks : [];

  // ✅ Enforce Month N+ for the FINAL month displayed (for ongoing services)
  const phases = phasesRaw
    ? (() => {
        const cleaned = phasesRaw
          .map((ph) => ({
            title: String(ph?.title ?? "").trim(),
            groups: Array.isArray(ph?.groups) ? ph.groups : [],
          }))
          .filter((ph) => ph.title && ph.groups.length);

        if (!cleaned.length) return cleaned;

        const withPlus = cleaned.map((ph, idx) => {
          if (idx !== cleaned.length - 1) return ph; // only last phase becomes N+
          const t = ph.title;
          return t.includes("+") ? ph : { ...ph, title: `${t}+` };
        });

        return withPlus;
      })()
    : null;

  return `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Digital Marketing Recommendations</title>
<style>
  /* KEEP YOUR CSS EXACTLY AS-IS */
  ${/* paste your <style> block here verbatim */ ""}
</style>
</head>
<body>

<header class="page-header">
  <img src="https://testenviromen2.wpenginepowered.com/wp-content/uploads/2025/12/pm.png">
</header>

<div class="wrapper">

<h1>Digital Marketing Recommendations</h1>

<div class="grid-2">
  <div class="col">
    <h2>Contact</h2>
    <p><span class="label">Name:</span> ${esc(data.contactName)}</p>
    <p><span class="label">Email:</span> ${esc(data.contactEmail)}</p>
    <p><span class="label">Phone:</span> ${esc(data.contactPhone)}</p>
  </div>

  <div class="col">
    <h2>Company</h2>
    <p><span class="label">Company:</span> ${esc(data.companyName)}</p>
    <p><span class="label">Website:</span> ${esc(data.website)}</p>
  </div>
</div>

<h2>Investment</h2>
<p><span class="label">Service:</span> ${esc(data.service)}</p>
<p><span class="label">Budget:</span> ${esc(data.budget)}</p>

${
  phases
    ? `
      ${phases
        .map((ph) => {
          const groups = Array.isArray(ph.groups) ? ph.groups : [];
          return `
            <h2>${esc(ph.title)}</h2>

            ${groups
              .map((g) => {
                const items = Array.isArray(g.items) ? g.items : [];
                if (!items.length) return "";

                return `
                  <h3>${esc(g.title)}</h3>
                  <table class="tasks-table">
                    <tr><th>Qty</th><th>Task Type</th><th>Notes</th></tr>
                    ${items
                      .map((t) => {
                        const qty = t.qty ?? "";
                        const label = t.label ?? "";
                        const notes = t.notes ?? "";
                        return `<tr><td>${esc(qty)}</td><td>${esc(label)}</td><td>${esc(notes)}</td></tr>`;
                      })
                      .join("")}
                  </table>
                `;
              })
              .join("")}
          `;
        })
        .join("")}
    `
    : `
      <h2>Month 1+</h2>
      <ul class="month-list">
        ${legacyMonth1Items.map((i) => `<li>${esc(i)}</li>`).join("")}
      </ul>

      <h2>Month 2+</h2>
      <p>${esc(legacyMonth2Overview)}</p>

      <table class="tasks-table">
        <tr><th>Qty</th><th>Task Type</th></tr>
        ${legacyTasks
          .map((t) => `<tr><td>${esc(t.qty)}</td><td>${esc(t.label)}</td></tr>`)
          .join("")}
      </table>
    `
}

<h2>Terms</h2>
<p>${esc(data.terms)}</p>

<h2>Authorizations</h2>
<p>${esc(data.authorization)}</p>

<div class="signature-block">
  <h3>Founder / Director of Strategy Signature</h3>
  ${data.founderSignatureUrl ? `<img src="${esc(data.founderSignatureUrl)}">` : ""}
  <p><span class="label">Date:</span> ${esc(data.founderSignedDate ?? "")}</p>
</div>

<div class="signature-block">
  <h3>Client Signature</h3>
  ${
    data.clientSignatureDataUrl
      ? `<img src="${esc(data.clientSignatureDataUrl)}">`
      : `<p>__________________________________________</p>`
  }
</div>

</div>
</body>
</html>
`;
}
