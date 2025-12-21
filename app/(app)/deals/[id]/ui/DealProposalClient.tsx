"use client";

import * as React from "react";
import type { Deal } from "@/lib/deals/types";
import type { DealProposal } from "@/lib/deals/deal-proposals/types";

import {
  buildPhasesFromTemplate,
  type ProposalPhase,
  type ProposalGroup,
} from "@/lib/deals/deal-proposals/builder";

import {
  upsertDraftProposal,
  submitProposal,
} from "@/lib/deals/deal-proposals/actions";
import { getProposalTemplate } from "@/lib/deals/deal-proposals/templates/queries";

type Props = {
  dealId: string;
  deal: Deal;
  initialProposal: DealProposal | null;
  serviceOptions: { id: string; label: string }[];
};

type ProposalEditor = {
  service_category_id: string | null;
  budget: number | null;
  phases: ProposalPhase[];
  terms?: string;
  authorization_sig?: string | null; // ✅ signature field (dataURL)
};

function dealProspectName(deal: Deal) {
  return `${deal.first_name ?? ""} ${deal.last_name ?? ""}`.trim();
}

const DEFAULT_TERMS = `*All work performed by Peak Marketing is done on a month to month basis. We want to earn your trust and prove value month in and month out. 
However, please understand that results are never immediate and the work takes time to materialize into ROI.

Payment will be collected on the monthly anniversary date, or date specified and agreed to
in writing by both Peak Marketing and The Client.

We ask that, should you desire to stop the relationship with Peak Marketing, that a
minimum 30 day notice be given in writing via email.

We look forward to working with you and helping you reach your business goals!`;

function emptyEditorFromDeal(deal: Deal): ProposalEditor {
  return {
    service_category_id: deal.service_category_id ?? null,
    budget: deal.budget ?? null,
    phases: [],
    terms: DEFAULT_TERMS,
    authorization_sig: null,
  };
}

function safeEditor(v: any, deal: Deal): ProposalEditor {
  if (!v || typeof v !== "object") return emptyEditorFromDeal(deal);

  // Back-compat: old drafts might still have `groups`
  const phasesFromSaved = Array.isArray(v.phases) ? (v.phases as ProposalPhase[]) : null;
  const groupsFromSaved = Array.isArray(v.groups) ? (v.groups as ProposalGroup[]) : null;

  const phases: ProposalPhase[] =
    phasesFromSaved ??
    (groupsFromSaved ? [{ key: "month_1", title: "Month 1", groups: groupsFromSaved }] : []);

  const terms =
    typeof v.terms === "string" && v.terms.trim().length
      ? v.terms
      : DEFAULT_TERMS;

  return {
    service_category_id:
      typeof v.service_category_id === "string"
        ? v.service_category_id
        : deal.service_category_id ?? null,
    budget: typeof v.budget === "number" ? v.budget : deal.budget ?? null,
    phases,
    terms,
    authorization_sig: typeof v.authorization_sig === "string" ? v.authorization_sig : null,
  };
}

/** ✅ Same signature pad approach as your client signer, but controlled (supports prefill) */
function SignaturePad({
  value,
  onChange,
}: {
  value: string;
  onChange: (dataUrl: string, hasInk: boolean) => void;
}) {
  const ref = React.useRef<HTMLCanvasElement | null>(null);
  const drawing = React.useRef(false);
  const didDraw = React.useRef(false);

  function getPos(e: React.PointerEvent) {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function start(e: React.PointerEvent) {
    if (!ref.current) return;
    drawing.current = true;

    const ctx = ref.current.getContext("2d")!;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";

    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);

    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
  }

  function move(e: React.PointerEvent) {
    if (!drawing.current || !ref.current) return;
    const ctx = ref.current.getContext("2d")!;
    const p = getPos(e);

    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    if (!didDraw.current) didDraw.current = true;
  }

  function end() {
    if (!ref.current) return;
    if (!drawing.current) return;

    drawing.current = false;

    if (didDraw.current) {
      onChange(ref.current.toDataURL("image/png"), true);
    } else {
      onChange("", false);
    }
  }

  function clear() {
    if (!ref.current) return;
    const ctx = ref.current.getContext("2d")!;
    ctx.clearRect(0, 0, ref.current.width, ref.current.height);
    didDraw.current = false;
    onChange("", false);
  }

  // Prefill canvas if value exists (e.g. saved draft)
  React.useEffect(() => {
    if (!ref.current) return;
    const c = ref.current;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);

    if (!value) {
      didDraw.current = false;
      return;
    }

    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      // fit image into canvas (keeps it simple)
      ctx.drawImage(img, 0, 0, c.width, c.height);
      didDraw.current = true;
    };
    img.src = value;
  }, [value]);

  return (
    <div>
      <div className="pm-label" style={{ marginTop: 4, marginBottom: 1 }}>
        Signature
      </div>

      <canvas
        ref={ref}
        width={560}
        height={80}
        style={{
          width: "100%",
          height: 80,
          borderRadius: 10,
          border: "1px solid var(--pm-border, rgba(255,255,255,.12))",
          background: "var(--pm-surface, rgba(255,255,255,.04))",
          touchAction: "none",
          cursor: "crosshair",
        }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
      />

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 0 }}>
        <button className="pm-btn" type="button" onClick={clear}>
          Clear
        </button>
      </div>
    </div>
  );
}

export default function DealProposalClient({
  dealId,
  deal,
  initialProposal,
  serviceOptions,
}: Props) {
  const [proposal, setProposal] = React.useState<DealProposal | null>(initialProposal);

  const [editor, setEditor] = React.useState<ProposalEditor>(() =>
    safeEditor(initialProposal?.editor_json, deal)
  );

  const [prospectName, setProspectName] = React.useState(initialProposal?.prospect_name ?? "");
  const [prospectEmail, setProspectEmail] = React.useState(initialProposal?.prospect_email ?? "");
  const [internalName, setInternalName] = React.useState(initialProposal?.internal_name ?? "");
  const [internalEmail, setInternalEmail] = React.useState(initialProposal?.internal_email ?? "");

  const [templateLoading, setTemplateLoading] = React.useState(false);
  const [templateError, setTemplateError] = React.useState<string>("");
  const [signingUrl, setSigningUrl] = React.useState<string>("");

  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => {
    const fallbackName = dealProspectName(deal);
    const fallbackEmail = deal.email ?? "";

    setProposal(initialProposal);

    setProspectName(initialProposal?.prospect_name ?? fallbackName);
    setProspectEmail(initialProposal?.prospect_email ?? fallbackEmail);

    setInternalName(initialProposal?.internal_name ?? "");
    setInternalEmail(initialProposal?.internal_email ?? "");

    setEditor(safeEditor(initialProposal?.editor_json, deal));
    setSigningUrl("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealId]);

  const canSubmit = proposal?.status === "draft" || proposal == null;
  const status = proposal?.status ?? "draft";

  async function handleGenerateTasks(mode: "fresh" | "applyBudget") {
    const serviceId = editor.service_category_id;
    if (!serviceId) return;

    setTemplateLoading(true);
    setTemplateError("");

    try {
      const tpl = await getProposalTemplate(serviceId);
      const nextPhases = buildPhasesFromTemplate(tpl.items, tpl.rules, editor.budget ?? null);

      setEditor((prev) => {
        if (mode === "applyBudget") {
          const notesByTemplate = new Map<string, string>();

          for (const ph of prev.phases ?? []) {
            for (const g of ph.groups ?? []) {
              for (const it of g.items ?? []) {
                notesByTemplate.set(it.template_id, it.notes ?? "");
              }
            }
          }

          const mergedNext: ProposalPhase[] = (nextPhases ?? []).map((ph) => ({
            ...ph,
            groups: (ph.groups ?? []).map((g) => ({
              ...g,
              items: (g.items ?? []).map((it) => {
                const notes = notesByTemplate.get(it.template_id);
                return notes !== undefined ? { ...it, notes } : it;
              }),
            })),
          }));

          return { ...prev, phases: mergedNext };
        }

        return { ...prev, phases: nextPhases };
      });
    } catch (e: any) {
      console.error(e);
      setTemplateError(e?.message ?? "Failed to load proposal template.");
    } finally {
      setTemplateLoading(false);
    }
  }

  React.useEffect(() => {
    if (!editor.service_category_id) return;
    if (editor.phases.length) return;
    handleGenerateTasks("fresh");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.service_category_id]);

  function patchPhaseGroupItem(
    phaseKey: ProposalPhase["key"],
    groupKey: string,
    templateId: string,
    patch: Partial<ProposalGroup["items"][number]>
  ) {
    const isReporting = String(groupKey ?? "").trim().toLowerCase() === "reporting";

    setEditor((prev) => ({
      ...prev,
      phases: (prev.phases ?? []).map((ph) => {
        const shouldPatchThisPhase = isReporting || ph.key === phaseKey;
        if (!shouldPatchThisPhase) return ph;

        return {
          ...ph,
          groups: (ph.groups ?? []).map((g) => {
            if (g.key !== groupKey) return g;
            return {
              ...g,
              items: (g.items ?? []).map((it) =>
                it.template_id === templateId ? { ...it, ...patch } : it
              ),
            };
          }),
        };
      }),
    }));
  }

  async function handleSaveDraft() {
    startTransition(async () => {
      try {
        const saved = await upsertDraftProposal({
          dealId,
          editor,
          prospectName: prospectName.trim() || null,
          prospectEmail: prospectEmail.trim() || null,
          internalName: internalName.trim() || null,
          internalEmail: internalEmail.trim() || null,
        });

        setProposal(saved);
        setSigningUrl("");
      } catch (e: any) {
        console.error(e);
        alert(e?.message ?? "Failed to save draft.");
      }
    });
  }

  async function handleSubmit() {
    startTransition(async () => {
      try {
        const saved = await upsertDraftProposal({
          dealId,
          editor,
          prospectName: prospectName.trim() || null,
          prospectEmail: prospectEmail.trim() || null,
          internalName: internalName.trim() || null,
          internalEmail: internalEmail.trim() || null,
        });

        setProposal(saved);

        const res = await submitProposal(dealId);
        setProposal(res.proposal);
        setSigningUrl(res.signingUrl);
      } catch (e: any) {
        console.error(e);
        alert(e?.message ?? "Failed to submit proposal.");
      }
    });
  }

  const phaseCount = editor.phases.length;
  const groupCount = editor.phases.reduce((acc, ph) => acc + (ph.groups?.length ?? 0), 0);

  return (
    <div className={pending ? "pm-is-saving" : undefined}>
      <div className="pm-card pm-proposal-card">
        <div className="pm-section-label" style={{ marginBottom: 10 }}>
          <span className="pm-section-label__text">Proposal builder</span>
          <span className="pm-divider" />
          <span className="pm-muted">
            Status: <strong>{status}</strong>
          </span>
        </div>

        {/* Top controls */}
        <div className="pm-grid-2">
          <label className="pm-field">
            <span className="pm-label">Service</span>
            <select
              className="pm-input"
              value={editor.service_category_id ?? ""}
              onChange={(e) =>
                setEditor((p) => ({
                  ...p,
                  service_category_id: e.target.value || null,
                  phases: [], // reset so auto-generate runs
                }))
              }
            >
              <option value="">Select service…</option>
              {serviceOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="pm-field">
            <span className="pm-label">Budget</span>
            <input
              className="pm-input"
              type="number"
              value={editor.budget ?? ""}
              placeholder="e.g. 1000"
              onChange={(e) =>
                setEditor((p) => ({
                  ...p,
                  budget: e.target.value ? Number(e.target.value) : null,
                }))
              }
            />
          </label>
        </div>

        {templateError ? (
          <div className="pm-muted" style={{ marginTop: 10 }}>
            {templateError}
          </div>
        ) : null}

        {signingUrl ? (
          <>
            <div className="pm-divider-1" role="separator" style={{ margin: "14px 0" }} />
            <div className="pm-field">
              <div className="pm-label">Signing link</div>
              <a className="pm-link" href={signingUrl} target="_blank" rel="noreferrer">
                {signingUrl}
              </a>
              <div className="pm-muted" style={{ marginTop: 6 }}>
                Open in an incognito window to test the prospect flow.
              </div>
            </div>
          </>
        ) : null}

        <div className="pm-divider-1" role="separator" style={{ margin: "14px 0" }} />

        {/* People */}
        <div className="pm-grid-2">
          <label className="pm-field">
            <span className="pm-label">Prospect name</span>
            <input
              className="pm-input"
              value={prospectName}
              onChange={(e) => setProspectName(e.target.value)}
              placeholder="John Smith"
            />
          </label>

          <label className="pm-field">
            <span className="pm-label">Prospect email</span>
            <input
              className="pm-input"
              value={prospectEmail}
              onChange={(e) => setProspectEmail(e.target.value)}
              placeholder="john@company.com"
            />
          </label>

          <label className="pm-field">
            <span className="pm-label">Internal name</span>
            <input
              className="pm-input"
              value={internalName}
              onChange={(e) => setInternalName(e.target.value)}
              placeholder="Brendan McNulty"
            />
          </label>

          <label className="pm-field">
            <span className="pm-label">Internal email</span>
            <input
              className="pm-input"
              value={internalEmail}
              onChange={(e) => setInternalEmail(e.target.value)}
              placeholder="brendan@mcnultymarketing.com"
            />
          </label>
        </div>

        <div className="pm-divider-1" />

        {/* Phases */}
        <div className="pm-section-label">
          <span className="pm-section-label__text">Task groups</span>
          <span className="pm-divider" />
          <span className="pm-muted">
            {phaseCount ? `${phaseCount} phases · ${groupCount} groups` : "No groups yet"}
            {templateLoading ? " · loading…" : ""}
          </span>
        </div>

        {/* Apply budget */}
        <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
          <button
            className="pm-create-btn-2"
            type="button"
            onClick={() => handleGenerateTasks("applyBudget")}
            disabled={!editor.service_category_id || templateLoading || pending}
          >
            Apply budget
          </button>

          <button
            className="pm-create-btn-2"
            type="button"
            onClick={() => handleGenerateTasks("fresh")}
            disabled={!editor.service_category_id || templateLoading || pending}
          >
            Regenerate groups
          </button>
        </div>

        {editor.phases.length ? (
          <div className="pm-proposalList">
            {editor.phases.map((ph) => (
              <div className="pm-proposal__phase" key={ph.key}>
                <div className="pm-section-label" style={{ marginTop: 14 }}>
                  <span className="pm-section-label__text">{ph.title}</span>
                  <span className="pm-divider" />
                  <span className="pm-muted">
                    {ph.groups.length ? `${ph.groups.length} groups` : "No groups"}
                  </span>
                </div>

                {ph.groups.map((g) => (
                  <div className="pm-proposal__group" key={`${ph.key}:${g.key}`}>
                    <div className="pm-proposal__top">
                      <div className="pm-proposal__title">{g.title}</div>
                      <div className="pm-muted" style={{ marginLeft: "auto" }}>
                        {g.items.filter((i) => i.included).length}/{g.items.length} included
                      </div>
                    </div>

                    <div />

                    <div className="pm-card-grid">
                      {g.items.map((it) => (
                        <div key={it.template_id} className="pm-proposal-row">
                          <div>
                            <input
                              className="pm-input"
                              type="number"
                              value={it.qty == null ? "" : String(it.qty)}
                              placeholder={it.qty == null ? "—" : ""}
                              disabled={it.qty == null}
                              onChange={(e) =>
                                patchPhaseGroupItem(ph.key, g.key, it.template_id, {
                                  qty: e.target.value ? Number(e.target.value) : 0,
                                })
                              }
                            />
                            {it.unit ? (
                              <div className="pm-muted" style={{ marginTop: 4 }}>
                                {it.unit}
                              </div>
                            ) : null}
                          </div>

                          <div>
                            <span className="pm-proposal__text">{it.label}</span>
                          </div>

                          <div>
                            <input
                              className="pm-input"
                              value={it.notes ?? ""}
                              placeholder="Notes…"
                              onChange={(e) =>
                                patchPhaseGroupItem(ph.key, g.key, it.template_id, {
                                  notes: e.target.value,
                                })
                              }
                            />
                          </div>

                          <div>
                            <input
                              type="checkbox"
                              checked={it.included}
                              onChange={(e) =>
                                patchPhaseGroupItem(ph.key, g.key, it.template_id, {
                                  included: e.target.checked,
                                })
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="pm-muted">Pick a service and task groups will generate automatically.</div>
        )}

        <div className="pm-divider-1" role="separator" style={{ margin: "14px 0" }} />

        {/* Terms / Authorization */}
        <div>
          <label className="pm-field">
            <span className="pm-label">Terms</span>
            <textarea
              className="pm-terms pm-desc"
              rows={10}
              value={editor.terms ?? ""}
              onChange={(e) => setEditor((p) => ({ ...p, terms: e.target.value }))}
              placeholder="Terms…"
            />
          </label>

          <div className="pm-field">

            <SignaturePad
              value={editor.authorization_sig ?? ""}
              onChange={(dataUrl, hasInk) => {
                // store only when ink exists (keeps DB clean)
                setEditor((p) => ({
                  ...p,
                  authorization_sig: hasInk && dataUrl ? dataUrl : null,
                }));
              }}
            />

            <div className="pm-muted" style={{ marginTop: 6 }}>
              This signature is saved with the draft and can be embedded in the PDF (separate from the prospect’s signature).
            </div>
          </div>
        </div>

        <div>
          <button className="pm-create-btn-2" type="button" onClick={handleSaveDraft} disabled={pending}>
            Save draft
          </button>

          <button className="pm-create-btn" type="button" onClick={handleSubmit} disabled={!canSubmit || pending}>
            Build & Send
          </button>
        </div>

        <div className="pm-muted" style={{ marginTop: 10 }}>
          Tip: Save draft before submitting so your PDF matches what you see here.
        </div>
      </div>
    </div>
  );
}
