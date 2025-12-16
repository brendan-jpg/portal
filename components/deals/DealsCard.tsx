"use client";

import * as React from "react";

export type DealStage =
  | "discovery"
  | "demo"
  | "negotiation"
  | "awaiting"
  | "lost"
  | "won";

export type DealServiceOption = { id: string; label: string };
export type DealBudgetOption = { value: number; label?: string };

export type Deal = {
  id: string;

  // header-ish
  company_name: string; // "Papa Hut Pizza"
  service_category_id?: string | null; // uuid
  budget?: number | null; // 250
  stage?: DealStage | null;

  // contact fields
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
};

export type DealActionDraft = {
  text: string;
  date: string; // yyyy-mm-dd
  notes: string;
  done: boolean;
};

type Props = {
  deal: Deal;

  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  budgetOptions: DealBudgetOption[];

  proposalHref?: string | null;

  // Use these to wire to Supabase (or local state) however you want
  onPatchDeal?: (dealId: string, patch: Partial<Deal>) => void;

  onCreateAction?: (
    dealId: string,
    action: { text: string; date: string; notes: string; done: boolean }
  ) => void;
};

function formatMoneyMonthly(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "";
  return `$${Number(n).toLocaleString("en-US")}/m`;
}

function getServiceLabel(
  serviceCategoryId: string | null | undefined,
  options: DealServiceOption[]
) {
  if (!serviceCategoryId) return "";
  return options.find((o) => o.id === serviceCategoryId)?.label ?? "";
}

export default function DealCard({
  deal,
  stageOptions,
  serviceOptions,
  budgetOptions,
  proposalHref,
  onPatchDeal,
  onCreateAction,
}: Props) {
  const [action, setAction] = React.useState<DealActionDraft>({
    text: "",
    date: "",
    notes: "",
    done: false,
  });

  const serviceLabel = getServiceLabel(deal.service_category_id ?? null, serviceOptions);
  const budgetLabel = formatMoneyMonthly(deal.budget ?? null);

  const titleLine = [
    deal.company_name?.trim(),
    serviceLabel ? `- ${serviceLabel}` : "",
    budgetLabel ? `- ${budgetLabel}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  function patch(p: Partial<Deal>) {
    onPatchDeal?.(deal.id, p);
  }

  function createAction() {
    const text = action.text.trim();
    if (!text) return;

    onCreateAction?.(deal.id, {
      text,
      date: action.date,
      notes: action.notes.trim(),
      done: action.done,
    });

    setAction({ text: "", date: "", notes: "", done: false });
  }

  return (
    <section className="pm-deal-card" data-id={deal.id} data-stage={deal.stage ?? ""}>
      {/* Header row */}
      <header className="pm-deal-card__head">
        <div className="pm-deal-card__titleWrap">
          <div className="pm-deal-card__titleLeft">
            {/* Budget icon (same vibe as your SVG) */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="pm-icon-inline pm-icon-budget"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 9c0-1.7-1.7-3-3.5-3S8 7 8 8.5s1.5 2.5 3.5 3 3.5 1.3 3.5 3-1.7 3-3.5 3S8 16.3 8 14.5"></path>
              <path d="M12 3v3"></path>
              <path d="M12 18v3"></path>
            </svg>

            <div className="pm-deal-card__title">
              <span className="pm-fancy-text">Deal</span>
              <br />
              {titleLine}
            </div>
          </div>

          <div className="pm-deal-card__stageWrap">
            <div className="pm-deal-card__stageLabel">Stage</div>

            <label className="pm-field">
              <span className="sr-only">Deal stage</span>
              <select
                className="pm-input pm-deal-stage"
                value={deal.stage ?? ""}
                onChange={(e) =>
                  patch({ stage: (e.target.value || null) as DealStage | null })
                }
              >
                <option value="">—</option>
                {stageOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </header>

      {/* Body 2-col */}
      <div className="pm-deal-card__body2col">
        {/* Left column */}
        <div className="pm-deal-card__col">
          {/* Contact grid */}
          <div className="pm-grid-2">
            <label className="pm-field">
              <span className="pm-label">First name</span>
              <input
                className="pm-input"
                type="text"
                value={deal.first_name ?? ""}
                placeholder="First name"
                autoComplete="off"
                onChange={(e) => patch({ first_name: e.target.value })}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Last name</span>
              <input
                className="pm-input"
                type="text"
                value={deal.last_name ?? ""}
                placeholder="Last name"
                autoComplete="off"
                onChange={(e) => patch({ last_name: e.target.value })}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Email</span>
              <input
                className="pm-input"
                type="email"
                value={deal.email ?? ""}
                placeholder="name@example.com"
                autoComplete="off"
                onChange={(e) => patch({ email: e.target.value })}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Phone</span>
              <input
                className="pm-input"
                type="text"
                value={deal.phone ?? ""}
                placeholder="(555) 555-5555"
                autoComplete="off"
                onChange={(e) => patch({ phone: e.target.value })}
              />
            </label>
          </div>

          <div className="pm-divider-1" role="separator" />

          {/* Company + Website */}
          <div className="pm-grid-2">
            <label className="pm-field">
              <span className="pm-label">Company</span>
              <input
                className="pm-input"
                type="text"
                value={deal.company_name ?? ""}
                placeholder="Company name"
                autoComplete="off"
                onChange={(e) => patch({ company_name: e.target.value })}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Website</span>
              <input
                className="pm-input"
                type="url"
                value={deal.website ?? ""}
                placeholder="https://example.com"
                autoComplete="off"
                onChange={(e) => patch({ website: e.target.value })}
              />
            </label>
          </div>

          <div className="pm-divider-1" role="separator" />

          {/* Service + Budget */}
          <div className="pm-grid-2">
            <label className="pm-field">
              <span className="pm-label">Service</span>
              <select
                className="pm-input"
                value={deal.service_category_id ?? ""}
                onChange={(e) => patch({ service_category_id: e.target.value || null })}
              >
                <option value="">—</option>
                {serviceOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="pm-field">
              <span className="pm-label">Budget</span>
              <select
                className="pm-input"
                value={deal.budget == null ? "" : String(deal.budget)}
                onChange={(e) =>
                  patch({ budget: e.target.value ? Number(e.target.value) : null })
                }
              >
                <option value="">Select budget…</option>
                {budgetOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label ?? opt.value}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Right column */}
        <div className="pm-deal-card__col">
          <div className="pm-deal-card__actionsHead">
            <h3 className="pm-deal-card__actionsTitle">Actions</h3>

            {proposalHref ? (
              <a className="pm-link" href={proposalHref}>
                View Proposal
              </a>
            ) : (
              <span className="pm-muted">View Proposal</span>
            )}
          </div>

          <div className="pm-divider-1" role="separator" />

          <div className="pm-action-group-wrap">
            <label className="pm-field">
              <span className="pm-label">Action</span>
              <input
                className="pm-input"
                type="text"
                value={action.text}
                placeholder="Action…"
                autoComplete="off"
                onChange={(e) => setAction((s) => ({ ...s, text: e.target.value }))}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Date</span>
              <input
                className="pm-input"
                type="date"
                value={action.date}
                onChange={(e) => setAction((s) => ({ ...s, date: e.target.value }))}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Notes</span>
              <textarea
                className="pm-input pm-autosize"
                value={action.notes}
                placeholder="Notes…"
                rows={3}
                onChange={(e) => setAction((s) => ({ ...s, notes: e.target.value }))}
              />
            </label>

            <label className="pm-field pm-action-status-wrap">
              <span className="pm-label">Status</span>
              <input
                className="pm-input pm-action-status"
                type="checkbox"
                checked={action.done}
                onChange={(e) => setAction((s) => ({ ...s, done: e.target.checked }))}
              />
            </label>

            <button className="pm-btn pm-action-create" type="button" onClick={createAction}>
              Create
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
