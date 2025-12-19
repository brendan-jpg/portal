export function proposalHtmlTemplate(data: {
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  companyName: string;
  website: string;
  service: string;
  budget: string;
  month1Items: string[];
  month2Overview: string;
  tasks: { qty: string; label: string }[];
  terms: string;
  authorization: string;
  founderSignatureUrl?: string;
  founderSignedDate?: string;
  clientSignatureDataUrl?: string;
}) {
  return `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Digital Marketing Recommendations</title>
<style>
  /* KEEP YOUR CSS EXACTLY AS-IS */
  ${/* paste your <style> block here verbatim */""}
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
    <p><span class="label">Name:</span> ${data.contactName}</p>
    <p><span class="label">Email:</span> ${data.contactEmail}</p>
    <p><span class="label">Phone:</span> ${data.contactPhone}</p>
  </div>

  <div class="col">
    <h2>Company</h2>
    <p><span class="label">Company:</span> ${data.companyName}</p>
    <p><span class="label">Website:</span> ${data.website}</p>
  </div>
</div>

<h2>Investment</h2>
<p><span class="label">Service:</span> ${data.service}</p>
<p><span class="label">Budget:</span> ${data.budget}</p>

<h2>Month 1</h2>
<ul class="month-list">
  ${data.month1Items.map(i => `<li>${i}</li>`).join("")}
</ul>

<h2>Month 2+</h2>
<p>${data.month2Overview}</p>

<table class="tasks-table">
  <tr><th>Qty</th><th>Task Type</th></tr>
  ${data.tasks.map(t => `<tr><td>${t.qty}</td><td>${t.label}</td></tr>`).join("")}
</table>

<h2>Terms</h2>
<p>${data.terms}</p>

<h2>Authorizations</h2>
<p>${data.authorization}</p>

<div class="signature-block">
  <h3>Founder / Director of Strategy Signature</h3>
  ${data.founderSignatureUrl ? `<img src="${data.founderSignatureUrl}">` : ""}
  <p><span class="label">Date:</span> ${data.founderSignedDate ?? ""}</p>
</div>

<div class="signature-block">
  <h3>Client Signature</h3>
  ${
    data.clientSignatureDataUrl
      ? `<img src="${data.clientSignatureDataUrl}">`
      : `<p>__________________________________________</p>`
  }
</div>

</div>
</body>
</html>
`;
}
