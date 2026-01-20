export function buildReportHtml(data: any) {
  const {
    project,
    cycle,
    deliverables,
  } = data;

  return `
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: Inter, system-ui, sans-serif; }
    h1 { margin-bottom: 4px; }
    h2 { margin-top: 32px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 32px; }
    th, td { padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: left; }
    .work-section { margin-top: 16px; }
    .work-section h3 { margin-bottom: 8px; font-size: 1.1em; }
    .work-section ul { margin: 0; padding-left: 20px; }
    .work-section li { margin-bottom: 4px; }
  </style>
</head>
<body>

<h1>${project.display_name}</h1>
<div>${project.company_name} · ${project.service_name}</div>
<div>Cycle ${cycle.cycle_index}</div>

<h2>Scope of Work</h2>
<table>
  <thead>
    <tr>
      <th>Deliverable</th>
      <th>Qty</th>
      <th>Frequency</th>
    </tr>
  </thead>
  <tbody>
    ${deliverables.map((d: any) => `
      <tr>
        <td>${d.task_type_label}</td>
        <td>${d.quantity ?? "–"}</td>
        <td>${d.frequency ?? "–"}</td>
      </tr>
    `).join("")}
  </tbody>
</table>

<h2>Work Completed</h2>
${deliverables
  .filter((d: any) => d.links && d.links.length > 0)
  .map((d: any) => `
    <div class="work-section">
      <h3>${d.task_type_label}</h3>
      <ul>
        ${d.links.map((url: string) => `
          <li><a href="${url}" target="_blank">${url}</a></li>
        `).join("")}
      </ul>
    </div>
  `).join("")}

</body>
</html>
`;
}