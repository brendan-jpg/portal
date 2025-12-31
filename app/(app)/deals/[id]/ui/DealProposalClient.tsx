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

type TaskFrequency = "none" | "daily" | "weekly" | "monthly" | null;
const FREQ_OPTIONS: { value: Exclude<TaskFrequency, null>; label: string }[] = [
  { value: "none", label: "None" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

type ProposalItemWithFreq = ProposalGroup["items"][number] & {
  frequency?: TaskFrequency;
};

type ProposalEditor = {
  service_category_id: string | null;
  budget: number | null;
  phases: (ProposalPhase & {
    groups: (ProposalGroup & { items: ProposalItemWithFreq[] })[];
  })[];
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

function normalizeFreq(v: any): TaskFrequency {
  const s = String(v ?? "").trim().toLowerCase();
  if (s === "none" || s === "daily" || s === "weekly" || s === "monthly") return s;
  return null;
}

function defaultFreqForPhase(phaseKeyOrTitle?: string | null): Exclude<TaskFrequency, null> {
  const raw = String(phaseKeyOrTitle ?? "").toLowerCase();
  const compact = raw.replace(/\s+/g, "");

  // Month 1 => none
  if (compact.includes("month1") || raw.includes("month 1") || raw.includes("month_1")) {
    return "none";
  }

  // Everything else defaults to monthly
  return "monthly";
}

function ensureFrequencies(phases: any[]): ProposalEditor["phases"] {
  const safePhases = Array.isArray(phases) ? phases : [];

  return safePhases.map((ph: any) => {
    const phaseKeyOrTitle = ph?.title ?? ph?.key ?? "";
    const def = defaultFreqForPhase(phaseKeyOrTitle);

    const groups = Array.isArray(ph?.groups) ? ph.groups : [];
    return {
      ...ph,
      groups: groups.map((g: any) => {
        const items = Array.isArray(g?.items) ? g.items : [];
        return {
          ...g,
          items: items.map((it: any) => ({
            ...it,
            frequency: normalizeFreq(it?.frequency) ?? def,
          })),
        };
      }),
    };
  });
}

function safeEditor(v: any, deal: Deal): ProposalEditor {
  if (!v || typeof v !== "object") return emptyEditorFromDeal(deal);

  // Back-compat: old drafts might still have `groups`
  const phasesFromSaved = Array.isArray(v.phases) ? (v.phases as ProposalPhase[]) : null;
  const groupsFromSaved = Array.isArray(v.groups) ? (v.groups as ProposalGroup[]) : null;

  const rawPhases: ProposalPhase[] =
    phasesFromSaved ??
    (groupsFromSaved ? [{ key: "month_1", title: "Month 1", groups: groupsFromSaved }] : []);

  const terms =
    typeof v.terms === "string" && v.terms.trim().length ? v.terms : DEFAULT_TERMS;

  return {
    service_category_id:
      typeof v.service_category_id === "string"
        ? v.service_category_id
        : deal.service_category_id ?? null,
    budget: typeof v.budget === "number" ? v.budget : deal.budget ?? null,
    phases: ensureFrequencies(rawPhases as any),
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
      ctx.drawImage(img, 0, 0, c.width, c.height);
      didDraw.current = true;
    };
    img.src = value;
  }, [value]);

  return (
    <div>
      <div className="label" style={{ marginTop: 4, marginBottom: 1 }}>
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
          border: "1px solid var(--border, rgba(255,255,255,.12))",
          background: "var(--surface, rgba(255,255,255,.04))",
          touchAction: "none",
          cursor: "crosshair",
        }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
      />

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 0 }}>
        <button className="btn" type="button" onClick={clear}>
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
      const nextPhasesRaw = buildPhasesFromTemplate(tpl.items, tpl.rules, editor.budget ?? null);

      // ✅ enforce default frequency per phase (Month 1 => none; Month 2+ => monthly)
      const nextPhases = ensureFrequencies(nextPhasesRaw as any) as any;

      setEditor((prev) => {
        if (mode === "applyBudget") {
          const notesByTemplate = new Map<string, string>();
          const freqByTemplate = new Map<string, TaskFrequency>();

          for (const ph of prev.phases ?? []) {
            for (const g of ph.groups ?? []) {
              for (const it of g.items ?? []) {
                notesByTemplate.set(it.template_id, it.notes ?? "");
                freqByTemplate.set(it.template_id, normalizeFreq((it as any).frequency));
              }
            }
          }

          const mergedNext: ProposalEditor["phases"] = (nextPhases ?? []).map((ph: any) => {
            const def = defaultFreqForPhase(ph?.title ?? ph?.key ?? "");
            return {
              ...ph,
              groups: (ph.groups ?? []).map((g: any) => ({
                ...g,
                items: (g.items ?? []).map((it: any) => {
                  const notes = notesByTemplate.get(it.template_id);
                  const prevFreq = freqByTemplate.get(it.template_id);

                  return {
                    ...it,
                    notes: notes !== undefined ? notes : it.notes,
                    frequency: normalizeFreq(prevFreq) ?? normalizeFreq(it.frequency) ?? def,
                  };
                }),
              })),
            };
          });

          return { ...prev, phases: mergedNext };
        }

        return { ...prev, phases: nextPhases as any };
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
    patch: Partial<ProposalItemWithFreq>
  ) {
    const isReporting = String(groupKey ?? "").trim().toLowerCase() === "reporting";

    setEditor((prev) => ({
      ...prev,
      phases: (prev.phases ?? []).map((ph) => {
        const shouldPatchThisPhase = isReporting || ph.key === phaseKey;
        if (!shouldPatchThisPhase) return ph;

        const def = defaultFreqForPhase(ph.title ?? ph.key);

        return {
          ...ph,
          groups: (ph.groups ?? []).map((g) => {
            if (g.key !== groupKey) return g;
            return {
              ...g,
              items: (g.items ?? []).map((it) =>
                it.template_id === templateId
                  ? {
                      ...it,
                      ...patch,
                      // keep frequency always defined once present
                      frequency:
                        "frequency" in patch
                          ? normalizeFreq((patch as any).frequency) ?? def
                          : normalizeFreq((it as any).frequency) ?? def,
                    }
                  : it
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
    <div className={pending ? "is-saving" : undefined}>
      <div className="card proposal-card">
        <div className="section-label" style={{ marginBottom: 10 }}>
          <span className="section-label__text">Proposal builder</span>
          <span className="divider" />
          <span className="muted">
            Status: <strong>{status}</strong>
          </span>
        </div>

        {/* Top controls */}
        <div className="grid-2">
          <label className="field">
            <span className="label">Service</span>
            <select
              className="input"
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

          <label className="field">
            <span className="label">Budget</span>
            <input
              className="input"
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
          <div className="muted" style={{ marginTop: 10 }}>
            {templateError}
          </div>
        ) : null}

        {signingUrl ? (
          <>
            <div className="divider-1" role="separator" style={{ margin: "14px 0" }} />
            <div className="field">
              <div className="label">Signing link</div>
              <a className="link" href={signingUrl} target="_blank" rel="noreferrer">
                {signingUrl}
              </a>
              <div className="muted" style={{ marginTop: 6 }}>
                Open in an incognito window to test the prospect flow.
              </div>
            </div>
          </>
        ) : null}

        <div className="divider-1" role="separator" style={{ margin: "14px 0" }} />

        {/* People */}
        <div className="grid-2">
          <label className="field">
            <span className="label">Prospect name</span>
            <input
              className="input"
              value={prospectName}
              onChange={(e) => setProspectName(e.target.value)}
              placeholder="John Smith"
            />
          </label>

          <label className="field">
            <span className="label">Prospect email</span>
            <input
              className="input"
              value={prospectEmail}
              onChange={(e) => setProspectEmail(e.target.value)}
              placeholder="john@company.com"
            />
          </label>

          <label className="field">
            <span className="label">Internal name</span>
            <input
              className="input"
              value={internalName}
              onChange={(e) => setInternalName(e.target.value)}
              placeholder="Brendan McNulty"
            />
          </label>

          <label className="field">
            <span className="label">Internal email</span>
            <input
              className="input"
              value={internalEmail}
              onChange={(e) => setInternalEmail(e.target.value)}
              placeholder="brendan@mcnultymarketing.com"
            />
          </label>
        </div>

        <div className="divider-1" />

        {/* Phases */}
        <div className="section-label">
          <span className="section-label__text">Task groups</span>
          <span className="divider" />
          <span className="muted">
            {phaseCount ? `${phaseCount} phases · ${groupCount} groups` : "No groups yet"}
            {templateLoading ? " · loading…" : ""}
          </span>
        </div>

        {/* Apply budget */}
        <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
          <button
            className="create-btn-2"
            type="button"
            onClick={() => handleGenerateTasks("applyBudget")}
            disabled={!editor.service_category_id || templateLoading || pending}
          >
            Apply budget
          </button>

          <button
            className="create-btn-2"
            type="button"
            onClick={() => handleGenerateTasks("fresh")}
            disabled={!editor.service_category_id || templateLoading || pending}
          >
            Regenerate groups
          </button>
        </div>

        {editor.phases.length ? (
          <div className="proposalList">
            {editor.phases.map((ph) => {
              const defFreq = defaultFreqForPhase(ph.title ?? ph.key);

              return (
                <div className="proposal__phase" key={ph.key}>
                  <div className="section-label" style={{ marginTop: 14 }}>
                    <span className="section-label__text">{ph.title}</span>
                    <span className="divider" />
                    <span className="muted">
                      {ph.groups.length ? `${ph.groups.length} groups` : "No groups"}
                    </span>
                  </div>

                  {ph.groups.map((g) => (
                    <div className="proposal__group" key={`${ph.key}:${g.key}`}>
                      <div className="proposal__top">
                        <div className="proposal__title">{g.title}</div>
                        <div className="muted" style={{ marginLeft: "auto" }}>
                          {g.items.filter((i) => i.included).length}/{g.items.length} included
                        </div>
                      </div>

                      <div />

                      <div className="card-grid">
                        {g.items.map((it) => (
                          <div key={it.template_id} className="proposal-row">
                            {/* Qty */}
                            <div>
                              <input
                                className="input"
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
                                <div className="muted" style={{ marginTop: 4 }}>
                                  {it.unit}
                                </div>
                              ) : null}
                            </div>

                            {/* Label */}
                            <div>
                              <span className="proposal__text">{it.label}</span>
                            </div>

                            {/* Notes */}
                            <div>
                              <input
                                className="input"
                                value={it.notes ?? ""}
                                placeholder="Notes…"
                                onChange={(e) =>
                                  patchPhaseGroupItem(ph.key, g.key, it.template_id, {
                                    notes: e.target.value,
                                  })
                                }
                              />
                            </div>

                            {/* Frequency */}
                            <div>
                              <select
                                className="input"
                                value={String(normalizeFreq((it as any).frequency) ?? defFreq)}
                                onChange={(e) =>
                                  patchPhaseGroupItem(ph.key, g.key, it.template_id, {
                                    frequency: normalizeFreq(e.target.value) ?? defFreq,
                                  })
                                }
                              >
                                {FREQ_OPTIONS.map((o) => (
                                  <option key={o.value} value={o.value}>
                                    {o.label}
                                  </option>
                                ))}
                              </select>
                              <div className="muted" style={{ marginTop: 4 }}>
                                Defaults: {ph.title?.toLowerCase().includes("month 1") ? "none" : "monthly"}
                              </div>
                            </div>

                            {/* Included */}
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
              );
            })}
          </div>
        ) : (
          <div className="muted">Pick a service and task groups will generate automatically.</div>
        )}

        <div className="divider-1" role="separator" style={{ margin: "14px 0" }} />

        {/* Terms / Authorization */}
        <div>
          <label className="field">
            <span className="label">Terms</span>
            <textarea
              className="terms desc"
              rows={10}
              value={editor.terms ?? ""}
              onChange={(e) => setEditor((p) => ({ ...p, terms: e.target.value }))}
              placeholder="Terms…"
            />
          </label>

          <div className="field">
            <SignaturePad
              value={editor.authorization_sig ?? ""}
              onChange={(dataUrl, hasInk) => {
                setEditor((p) => ({
                  ...p,
                  authorization_sig: hasInk && dataUrl ? dataUrl : null,
                }));
              }}
            />

            <div className="muted" style={{ marginTop: 6 }}>
              This signature is saved with the draft and can be embedded in the PDF (separate from the
              prospect’s signature).
            </div>
          </div>
        </div>

        <div>
          <button className="create-btn-2" type="button" onClick={handleSaveDraft} disabled={pending}>
            Save draft
          </button>

          <button
            className="create-btn"
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit || pending}
          >
            Build & Send
          </button>
        </div>

        <div className="muted" style={{ marginTop: 10 }}>
          Tip: Save draft before submitting so your PDF matches what you see here.
        </div>
      </div>
    </div>
  );
}
