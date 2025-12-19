type RenderInput = {
  dealId: string;
  proposalVersion: number;
  editor: any;
  prospectName?: string | null;
  prospectEmail?: string | null;
  internalName?: string | null;
  internalEmail?: string | null;

  // signatures (optional)
  signedByName?: string | null;
  signedAt?: string | null;
  signatureDataUrl?: string | null; // for signed PDF if you embed image
};

export function renderProposalHtml(input: RenderInput) {
  const {
    proposalVersion,
    editor,
    prospectName,
    internalName,
    signedByName,
    signedAt,
    signatureDataUrl,
  } = input;

  const title = editor?.title ?? "Proposal";
  const sections: any[] = editor?.sections ?? [];

  const sectionsHtml = sections
    .map((s) => {
      if (s.type === "heading") return `<h2>${escapeHtml(s.text ?? "")}</h2>`;
      if (s.type === "paragraph") return `<p>${escapeHtml(s.text ?? "")}</p>`;
      if (s.type === "bullets") {
        const items = (s.items ?? []).map((i: string) => `<li>${escapeHtml(i)}</li>`).join("");
        return `<ul>${items}</ul>`;
      }
      return "";
    })
    .join("\n");

  const sigBlock =
    signedByName || signatureDataUrl
      ? `
        <div class="sig">
          <div><strong>Signed by:</strong> ${escapeHtml(signedByName ?? "")}</div>
          <div><strong>Date:</strong> ${escapeHtml(signedAt ?? "")}</div>
          ${signatureDataUrl ? `<img class="sig-img" src="${signatureDataUrl}" alt="Signature" />` : ""}
        </div>
      `
      : "";

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      --pm-text: #111;
      --pm-text-muted: #555;
      --pm-surface: #fff;
      --pm-border: rgba(0,0,0,.12);
    }
    body {
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial;
      color: var(--pm-text);
      background: var(--pm-surface);
      margin: 0;
      padding: 32px;
    }
    .wrap { max-width: 800px; margin: 0 auto; }
    .kicker { color: var(--pm-text-muted); font-size: 12px; margin-bottom: 6px; }
    h1 { margin: 0 0 10px; font-size: 28px; }
    h2 { margin: 20px 0 8px; font-size: 18px; }
    p, li { color: var(--pm-text); line-height: 1.5; }
    .meta { margin-top: 8px; color: var(--pm-text-muted); font-size: 13px; }
    .sig {
      margin-top: 28px;
      padding-top: 14px;
      border-top: 1px solid var(--pm-border);
      font-size: 14px;
    }
    .sig-img { margin-top: 8px; max-width: 260px; height: auto; border: 1px solid var(--pm-border); }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="kicker">Proposal v${proposalVersion}</div>
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">
      <div><strong>Prospect:</strong> ${escapeHtml(prospectName ?? "")}</div>
      <div><strong>Prepared by:</strong> ${escapeHtml(internalName ?? "")}</div>
    </div>

    <div class="content">
      ${sectionsHtml}
    </div>

    ${sigBlock}
  </div>
</body>
</html>`;
}

function escapeHtml(s: string) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
