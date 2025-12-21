"use client";

import * as React from "react";
import type { Deal } from "@/lib/deals/types";
import type { DealProposal } from "@/lib/deals/deal-proposals/types";

import {
  buildPhasesFromTemplate,
  type ProposalPhase,
  type ProposalGroup,
} from "@/lib/deals/deal-proposals/builder";

import { upsertDraftProposal, submitProposal } from "@/lib/deals/deal-proposals/actions";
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
  authorization?: string;
};

function dealProspectName(deal: Deal) {
  return `${deal.first_name ?? ""} ${deal.last_name ?? ""}`.trim();
}

function emptyEditorFromDeal(deal: Deal): ProposalEditor {
  return {
    service_category_id: deal.service_category_id ?? null,
    budget: deal.budget ?? null,
    phases: [],
    terms: "",
    authorization: "",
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

  return {
    service_category_id:
      typeof v.service_category_id === "string"
        ? v.service_category_id
        : deal.service_category_id ?? null,
    budget: typeof v.budget === "number" ? v.budget : deal.budget ?? null,
    phases,
    terms: typeof v.terms === "string" ? v.terms : "",
    authorization: typeof v.authorization === "string" ? v.authorization : "",
  };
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
          // Preserve notes while applying qty/included from rules
          const notesByTemplate = new Map<string, string>();

          for (const ph of prev.phases ?? []) {
            for (const g of ph.groups ?? []) {
              for (const it of g.items ?? []) {
                // store even empty notes so user clearing a note persists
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

        // fresh generate: replace phases entirely
        return { ...prev, phases: nextPhases };
      });
    } catch (e: any) {
      console.error(e);
      setTemplateError(e?.message ?? "Failed to load proposal template.");
    } finally {
      setTemplateLoading(false);
    }
  }

  // Auto-generate ONCE when a service is selected and no phases exist yet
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
                  <span className="pm-muted">{ph.groups.length ? `${ph.groups.length} groups` : "No groups"}</span>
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
        <div className="pm-grid-2">
          <label className="pm-field">
            <span className="pm-label">Terms</span>
            <textarea
              className="pm-desc"
              rows={6}
              value={editor.terms ?? ""}
              onChange={(e) => setEditor((p) => ({ ...p, terms: e.target.value }))}
              placeholder="Terms…"
            />
          </label>

          <label className="pm-field">
            <span className="pm-label">Authorization</span>
            <textarea
              className="pm-desc"
              rows={6}
              value={editor.authorization ?? ""}
              onChange={(e) => setEditor((p) => ({ ...p, authorization: e.target.value }))}
              placeholder="Authorization…"
            />
          </label>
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
