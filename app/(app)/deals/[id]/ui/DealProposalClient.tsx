"use client";

import * as React from "react";
import type { Deal } from "@/lib/deals/types";
import type { DealProposal } from "@/lib/deals/deal-proposals/types";

import {
  upsertDraftProposal,
  submitProposal,
} from "@/lib/deals/deal-proposals/actions";
import { getProposalTemplate } from "@/lib/deals/deal-proposals/templates/queries";
import {
  buildGroupsFromTemplate,
  type ProposalGroup,
} from "@/lib/deals/deal-proposals/builder";

type Props = {
  dealId: string;
  deal: Deal;
  initialProposal: DealProposal | null;
  serviceOptions: { id: string; label: string }[];
};

type ProposalEditor = {
  service_category_id: string | null;
  budget: number | null;
  groups: ProposalGroup[];
  terms?: string;
  authorization?: string;
};

function moneyMonthly(n?: number | null) {
  if (n == null || Number.isNaN(Number(n))) return "";
  return `$${Number(n).toLocaleString("en-US")}/m`;
}

function emptyEditorFromDeal(deal: Deal): ProposalEditor {
  return {
    service_category_id: deal.service_category_id ?? null,
    budget: deal.budget ?? null,
    groups: [],
    terms: "",
    authorization: "",
  };
}

function safeEditor(v: any, deal: Deal): ProposalEditor {
  if (!v || typeof v !== "object") return emptyEditorFromDeal(deal);

  return {
    service_category_id:
      typeof v.service_category_id === "string"
        ? v.service_category_id
        : deal.service_category_id ?? null,
    budget:
      typeof v.budget === "number" ? v.budget : (deal.budget ?? null),
    groups: Array.isArray(v.groups) ? (v.groups as ProposalGroup[]) : [],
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
  const [proposal, setProposal] = React.useState<DealProposal | null>(
    initialProposal
  );

  const [editor, setEditor] = React.useState<ProposalEditor>(() =>
    safeEditor(initialProposal?.editor_json, deal)
  );

  const [prospectName, setProspectName] = React.useState(
    initialProposal?.prospect_name ?? ""
  );
  const [prospectEmail, setProspectEmail] = React.useState(
    initialProposal?.prospect_email ?? ""
  );
  const [internalName, setInternalName] = React.useState(
    initialProposal?.internal_name ?? ""
  );
  const [internalEmail, setInternalEmail] = React.useState(
    initialProposal?.internal_email ?? ""
  );

  const [templateLoading, setTemplateLoading] = React.useState(false);
  const [templateError, setTemplateError] = React.useState<string>("");
  const [signingUrl, setSigningUrl] = React.useState<string>("");

  const [pending, startTransition] = React.useTransition();

  // Keep deal-derived defaults in sync if user switches deals
  React.useEffect(() => {
    setProposal(initialProposal);
    setProspectName(initialProposal?.prospect_name ?? "");
    setProspectEmail(initialProposal?.prospect_email ?? "");
    setInternalName(initialProposal?.internal_name ?? "");
    setInternalEmail(initialProposal?.internal_email ?? "");
    setEditor(safeEditor(initialProposal?.editor_json, deal));
    setSigningUrl("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealId]);

  const canGenerate = Boolean(editor.service_category_id);
  const canSubmit = proposal?.status === "draft" || proposal == null;
  const status = proposal?.status ?? "draft";

  async function handleGenerateTasks(mode: "fresh" | "applyBudget") {
    const serviceId = editor.service_category_id;
    if (!serviceId) return;

    setTemplateLoading(true);
    setTemplateError("");

    try {
      const tpl = await getProposalTemplate(serviceId);

      const nextGroups = buildGroupsFromTemplate(
        tpl.items,
        tpl.rules,
        editor.budget ?? null
      );

      setEditor((prev) => {
        if (mode === "applyBudget") {
          // Only update qty/included for matching template items; preserve notes + existing structure where possible
          const nextByTemplate = new Map<
            string,
            { included: boolean; qty: number | null }
          >();

          for (const g of nextGroups) {
            for (const it of g.items) {
              nextByTemplate.set(it.template_id, {
                included: it.included,
                qty: it.qty,
              });
            }
          }

          const merged: ProposalGroup[] = (prev.groups ?? []).map((g) => ({
            ...g,
            items: (g.items ?? []).map((it) => {
              const next = nextByTemplate.get(it.template_id);
              if (!next) return it;
              return { ...it, included: next.included, qty: next.qty };
            }),
          }));

          return { ...prev, groups: merged };
        }

        // fresh generate: replace groups entirely
        return { ...prev, groups: nextGroups };
      });
    } catch (e: any) {
      console.error(e);
      setTemplateError(e?.message ?? "Failed to load proposal template.");
    } finally {
      setTemplateLoading(false);
    }
  }

  // Auto-generate ONCE when a service is selected and no groups exist yet
  React.useEffect(() => {
    if (!editor.service_category_id) return;
    if (editor.groups.length) return;
    handleGenerateTasks("fresh");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.service_category_id]);

  function patchGroupItem(
    groupKey: string,
    templateId: string,
    patch: Partial<ProposalGroup["items"][number]>
  ) {
    setEditor((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => {
        if (g.key !== groupKey) return g;
        return {
          ...g,
          items: g.items.map((it) =>
            it.template_id === templateId ? { ...it, ...patch } : it
          ),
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
        // ensure latest editor is saved (so submit uses correct editor_json)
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

  return (
    <div className={pending ? "pm-is-saving" : undefined}>
      <div className="pm-card" style={{ padding: 16 }}>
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
                  // changing service should reset groups so auto-generate runs
                  groups: [],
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
            <div className="pm-muted" style={{ marginTop: 6 }}>
              Current deal: {moneyMonthly(deal.budget ?? null)}
            </div>
          </label>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            marginTop: 12,
            flexWrap: "wrap",
          }}
        >
          <button
            className="pm-btn"
            type="button"
            disabled={!canGenerate || templateLoading}
            onClick={() => handleGenerateTasks("fresh")}
          >
            {templateLoading ? "Loading…" : "Generate task groups"}
          </button>

          <button
            className="pm-btn"
            type="button"
            disabled={!canGenerate || !editor.groups.length || templateLoading}
            onClick={() => handleGenerateTasks("applyBudget")}
          >
            Apply budget quantities
          </button>

          <div style={{ flex: 1 }} />

          <button
            className="pm-btn"
            type="button"
            onClick={handleSaveDraft}
            disabled={pending}
          >
            Save draft
          </button>
        </div>

        {templateError ? (
          <div className="pm-muted" style={{ marginTop: 10 }}>
            {templateError}
          </div>
        ) : null}

        {signingUrl ? (
          <>
            <div
              className="pm-divider-1"
              role="separator"
              style={{ margin: "14px 0" }}
            />
            <div className="pm-field">
              <div className="pm-label">Signing link</div>
              <a
                className="pm-link"
                href={signingUrl}
                target="_blank"
                rel="noreferrer"
              >
                {signingUrl}
              </a>
              <div className="pm-muted" style={{ marginTop: 6 }}>
                Open in an incognito window to test the prospect flow.
              </div>
            </div>
          </>
        ) : null}

        <div
          className="pm-divider-1"
          role="separator"
          style={{ margin: "14px 0" }}
        />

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

        <div
          className="pm-divider-1"
          role="separator"
          style={{ margin: "14px 0" }}
        />

        {/* Groups */}
        <div className="pm-section-label" style={{ marginBottom: 10 }}>
          <span className="pm-section-label__text">Task groups</span>
          <span className="pm-divider" />
          <span className="pm-muted">
            {editor.groups.length
              ? `${editor.groups.length} groups`
              : "No groups yet"}
          </span>
        </div>

        {editor.groups.length ? (
          <div className="pm-deal-actionsList" style={{ display: "grid", gap: 12 }}>
            {editor.groups.map((g) => (
              <div key={g.key} className="pm-card" style={{ padding: 12 }}>
                <div
                  className="pm-deal-action__top"
                  style={{ display: "flex", alignItems: "center", gap: 10 }}
                >
                  <div
                    className="pm-deal-action__title"
                    style={{ fontWeight: 800 }}
                  >
                    {g.title}
                  </div>
                  <div className="pm-muted" style={{ marginLeft: "auto" }}>
                    {g.items.filter((i) => i.included).length}/{g.items.length}{" "}
                    included
                  </div>
                </div>

                <div
                  className="pm-divider-1"
                  role="separator"
                  style={{ margin: "10px 0" }}
                />

                <div style={{ display: "grid", gap: 8 }}>
                  {g.items.map((it) => (
                    <div
                      key={it.template_id}
                      className="pm-deal-action"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 120px 120px",
                        gap: 10,
                        alignItems: "center",
                      }}
                    >
                      <div
                        className="pm-deal-action__text"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={it.included}
                          onChange={(e) =>
                            patchGroupItem(g.key, it.template_id, {
                              included: e.target.checked,
                            })
                          }
                        />
                        <span style={{ opacity: it.included ? 1 : 0.55 }}>
                          {it.label}
                        </span>
                      </div>

                      <div>
                        <input
                          className="pm-input"
                          type="number"
                          value={it.qty == null ? "" : String(it.qty)}
                          placeholder={it.qty == null ? "—" : ""}
                          disabled={it.qty == null}
                          onChange={(e) =>
                            patchGroupItem(g.key, it.template_id, {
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
                        <input
                          className="pm-input"
                          value={it.notes ?? ""}
                          placeholder="Notes…"
                          onChange={(e) =>
                            patchGroupItem(g.key, it.template_id, {
                              notes: e.target.value,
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
        ) : (
          <div className="pm-muted">
            Pick a service and task groups will generate automatically.
          </div>
        )}

        <div
          className="pm-divider-1"
          role="separator"
          style={{ margin: "14px 0" }}
        />

        {/* Terms / Authorization */}
        <div className="pm-grid-2">
          <label className="pm-field">
            <span className="pm-label">Terms</span>
            <textarea
              className="pm-desc"
              rows={6}
              value={editor.terms ?? ""}
              onChange={(e) =>
                setEditor((p) => ({ ...p, terms: e.target.value }))
              }
              placeholder="Terms…"
            />
          </label>

          <label className="pm-field">
            <span className="pm-label">Authorization</span>
            <textarea
              className="pm-desc"
              rows={6}
              value={editor.authorization ?? ""}
              onChange={(e) =>
                setEditor((p) => ({ ...p, authorization: e.target.value }))
              }
              placeholder="Authorization…"
            />
          </label>

        </div>
          <div>          
            <button
            className="pm-create-btn"
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit || pending}
          >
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
