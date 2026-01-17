export function buildReportHtml(data: any) {
  const {
    project,
    cycle,
    deliverables,
    artifacts,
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
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 8px; border-bottom: 1px solid #e5e7eb; }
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
    ${deliverables.map((d: { task_type_label: any; quantity: any; frequency: any; }) => `
      <tr>
        <td>${d.task_type_label}</td>
        <td>${d.quantity ?? "—"}</td>
        <td>${d.frequency ?? "—"}</td>
      </tr>
    `).join("")}
  </tbody>
</table>

<h2>Work Completed</h2>
<ul>
  ${artifacts.map((a: { label: any; url: any; }) => `
    <li>
      ${a.label} —
      <a href="${a.url}" target="_blank">View</a>
    </li>
  `).join("")}
</ul>

</body>
</html>
`;
}
