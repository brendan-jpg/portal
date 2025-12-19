"use client";

import * as React from "react";
import { useInlineDraft } from "@/components/shared/useInlineDraft";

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

  company_name: string;
  service_category_id?: string | null;
  budget?: number | null;
  stage?: DealStage | null;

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

// matches lib/deals/deal-actions/types.ts
export type DealAction = {
  id: string;
  deal_id: string;

  action?: string | null;
  notes?: string | null;
  action_date?: string | null; // YYYY-MM-DD
  status: boolean;

  created_at?: string;
  updated_at?: string;
};

type CreateInput = Omit<Deal, "id">;

type Props = {
  deal: Deal;

  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  budgetOptions: DealBudgetOption[];

  proposalHref?: string | null;

  /** NEW: actions for this deal */
  actions?: DealAction[];

  // edit mode
  onPatchDeal?: (dealId: string, patch: Partial<Deal>) => void;

  onCreateAction?: (
    dealId: string,
    action: { text: string; date: string; notes: string; done: boolean }
  ) => void;

  // create mode
  mode?: "edit" | "create";
  onCreateDeal?: (input: CreateInput) => void | Promise<void>;

  /**
   * Back-compat only: keep prop so callers don't break,
   * but we intentionally do NOT render a Cancel button anymore.
   */
  onCancelCreate?: () => void;
};

type ActionCycle = "all" | "last" | "next";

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

function emptyDealDraft(): Deal {
  return {
    id: "draft",
    company_name: "",
    stage: "discovery",
    service_category_id: null,
    budget: null,
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    website: "",
  };
}

function normOptionalText(v: string): string | null {
  const t = (v ?? "").trim();
  return t ? t : null;
}

function formatDateMDY(date?: string | null) {
  if (!date) return "";

  const [y, m, d] = date.split("-");
  if (!y || !m || !d) return date;

  return `${Number(m)}/${Number(d)}/${y.slice(-2)}`;
}


function todayYYYYMMDD() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function cmpAsc(a?: string | null, b?: string | null) {
  return String(a ?? "").localeCompare(String(b ?? ""));
}
function cmpDesc(a?: string | null, b?: string | null) {
  return -cmpAsc(a, b);
}

function sortActionsForAll(list: DealAction[], today: string) {
  // Upcoming first, then past, each by date asc. No-date at end.
  const copy = [...list];
  copy.sort((a, b) => {
    const ad = (a.action_date ?? "").trim();
    const bd = (b.action_date ?? "").trim();

    const aHas = Boolean(ad);
    const bHas = Boolean(bd);
    if (!aHas && !bHas) return 0;
    if (!aHas) return 1;
    if (!bHas) return -1;

    const aUpcoming = ad >= today;
    const bUpcoming = bd >= today;
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;

    return cmpAsc(ad, bd);
  });
  return copy;
}

function pickLast(actions: DealAction[], today: string) {
  // Prefer done OR past, most recent date
  const candidates = actions.filter((a) => {
    const done = Boolean(a.status);
    const dt = (a.action_date ?? "").trim();
    const past = dt && dt < today;
    return done || past;
  });

  if (candidates.length) {
    return [...candidates].sort((x, y) => cmpDesc(x.action_date, y.action_date))[0];
  }

  // Fallback: latest dated
  const dated = actions.filter((a) => (a.action_date ?? "").trim());
  if (dated.length) {
    return [...dated].sort((x, y) => cmpDesc(x.action_date, y.action_date))[0];
  }

  return actions[0] ?? null;
}

function pickNext(actions: DealAction[], today: string) {
  // Prefer upcoming AND not done, soonest date
  const candidates = actions.filter((a) => {
    const done = Boolean(a.status);
    const dt = (a.action_date ?? "").trim();
    const upcoming = dt && dt >= today;
    return !done && upcoming;
  });

  if (candidates.length) {
    return [...candidates].sort((x, y) => cmpAsc(x.action_date, y.action_date))[0];
  }

  // Fallback: earliest not done
  const notDone = actions.filter((a) => !Boolean(a.status));
  if (notDone.length) {
    const dated = notDone.filter((a) => (a.action_date ?? "").trim());
    if (dated.length) {
      return [...dated].sort((x, y) => cmpAsc(x.action_date, y.action_date))[0];
    }
    return notDone[0];
  }

  return null;
}

function ActionItem({ a }: { a: DealAction }) {
  const done = Boolean(a.status);
  const date = formatDateMDY(a.action_date);
  const title = (a.action ?? "").trim();
  const notes = (a.notes ?? "").trim();

  return (
    <div className="pm-deal-action">
        <div className="pm-deal-action__title">
          <span className={done ? "pm-badge is-done" : "pm-badge is-open"}>
            {done ? "Closed" : "Open"}
          </span>
          <span className="pm-deal-action__text">{title || "—"}</span>
        </div>

      {notes ? <div className="pm-deal-action__notes">{notes}</div> : null}
      {date ? <div className="pm-deal-action__date">{date}</div> : null}
    </div>
  );
}

export default function DealCard({
  deal,
  stageOptions,
  serviceOptions,
  budgetOptions,
  proposalHref,
  actions = [],
  onPatchDeal,
  onCreateAction,

  mode = "edit",
  onCreateDeal,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onCancelCreate,
}: Props) {
  const isCreate = mode === "create";

  const [draft, setDraft] = React.useState<Deal>(() =>
    isCreate ? emptyDealDraft() : deal
  );

  // keep draft in sync in edit mode when selected deal changes
  React.useEffect(() => {
    if (!isCreate) setDraft(deal);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deal.id, isCreate, deal]);

  const [action, setAction] = React.useState<DealActionDraft>({
    text: "",
    date: "",
    notes: "",
    done: false,
  });

  const [cycle, setCycle] = React.useState<ActionCycle>("next");

  /**
   * Inline typing fields (EDIT MODE): local draft + commit on blur/enter.
   * In CREATE MODE: we render using `draft` and ignore commits.
   */
  const firstName = useInlineDraft<string>({
    value: isCreate ? String(draft.first_name ?? "") : String(deal.first_name ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      onPatchDeal?.(deal.id, { first_name: normOptionalText(next) });
    },
  });

  const lastName = useInlineDraft<string>({
    value: isCreate ? String(draft.last_name ?? "") : String(deal.last_name ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      onPatchDeal?.(deal.id, { last_name: normOptionalText(next) });
    },
  });

  const email = useInlineDraft<string>({
    value: isCreate ? String(draft.email ?? "") : String(deal.email ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      onPatchDeal?.(deal.id, { email: normOptionalText(next) });
    },
  });

  const phone = useInlineDraft<string>({
    value: isCreate ? String(draft.phone ?? "") : String(deal.phone ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      onPatchDeal?.(deal.id, { phone: normOptionalText(next) });
    },
  });

  const companyName = useInlineDraft<string>({
    value: isCreate ? String(draft.company_name ?? "") : String(deal.company_name ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      onPatchDeal?.(deal.id, { company_name: next });
    },
  });

  const website = useInlineDraft<string>({
    value: isCreate ? String(draft.website ?? "") : String(deal.website ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      onPatchDeal?.(deal.id, { website: normOptionalText(next) });
    },
  });

  const serviceLabel = getServiceLabel(draft.service_category_id ?? null, serviceOptions);
  const budgetLabel = formatMoneyMonthly(draft.budget ?? null);

  const titleLine = [
    (draft.company_name ?? "").trim(),
    serviceLabel ? `- ${serviceLabel}` : "",
    budgetLabel ? `- ${budgetLabel}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  function patch(p: Partial<Deal>) {
    if (isCreate) {
      setDraft((prev) => ({ ...prev, ...p }));
      return;
    }
    onPatchDeal?.(deal.id, p);
  }

  async function handleCreateDeal() {
    const company = (draft.company_name ?? "").trim();
    if (!company) return;

    const payload: CreateInput = {
      company_name: company,
      stage: (draft.stage ?? "discovery") as DealStage,

      service_category_id: draft.service_category_id ?? null,
      budget: draft.budget ?? null,

      first_name: (draft.first_name ?? "").trim() || null,
      last_name: (draft.last_name ?? "").trim() || null,
      email: (draft.email ?? "").trim() || null,
      phone: (draft.phone ?? "").trim() || null,
      website: (draft.website ?? "").trim() || null,
    };

    await onCreateDeal?.(payload);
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

  const today = todayYYYYMMDD();

  const allSorted = React.useMemo(() => sortActionsForAll(actions, today), [actions, today]);
  const last = React.useMemo(() => pickLast(allSorted, today), [allSorted, today]);
  const next = React.useMemo(() => pickNext(allSorted, today), [allSorted, today]);

  const visibleActions =
    cycle === "all" ? allSorted : cycle === "last" ? (last ? [last] : []) : next ? [next] : [];

  const isActive = (k: ActionCycle) => (cycle === k ? "is-active" : "");

  return (
    <div
      className="pm-card pm-deal-card pm-inline-editor"
      data-post={isCreate ? "draft" : deal.id}
      data-stage={draft.stage ?? ""}
      data-mode={isCreate ? "create" : "edit"}
    >
      {/* ROW 1: Header / Title + Stage */}
      <div className="pm-card__row__1">
        <div className="pm-card__title_icon_wrap">
          <div className="pm-card__icon" aria-hidden="true">
            <span className="pm-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 9c0-1.7-1.7-3-3.5-3S8 7 8 8.5s1.5 2.5 3.5 3 3.5 1.3 3.5 3-1.7 3-3.5 3S8 16.3 8 14.5" />
                <path d="M12 3v3" />
                <path d="M12 18v3" />
              </svg>
            </span>

            <div className="pm-card__title">
              <span className="pm-card__title_kicker">{isCreate ? "New Deal" : "Deal"}</span>
              <span className="pm-card__title_value">
                {titleLine || (isCreate ? "Fill out the fields below…" : "—")}
              </span>
            </div>
          </div>
        </div>

        <div className="pm-field">
          <div className="pm-label">Stage</div>
          <select
            className="pm-input pm-deal-stage"
            value={draft.stage ?? ""}
            onChange={(e) => patch({ stage: (e.target.value || null) as DealStage | null })}
          >
            <option value="">—</option>
            {stageOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* BODY ROW: 2-column layout */}
      <div className="pm-card__row__2">
        {/* LEFT COLUMN: Deal fields */}
        <div className="pm-card__col__1">
          <div className="pm-grid-2">
            <label className="pm-field">
              <span className="pm-label">First name</span>
              <input
                className="pm-input"
                type="text"
                placeholder="First name"
                autoComplete="off"
                value={isCreate ? String(draft.first_name ?? "") : firstName.draft}
                onChange={(e) => {
                  if (isCreate) setDraft((d) => ({ ...d, first_name: e.target.value }));
                  else firstName.setDraft(e.target.value);
                }}
                onFocus={isCreate ? undefined : firstName.bind.onFocus}
                onBlur={isCreate ? undefined : firstName.bind.onBlur}
                onKeyDown={isCreate ? undefined : firstName.bind.onKeyDown}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Last name</span>
              <input
                className="pm-input"
                type="text"
                placeholder="Last name"
                autoComplete="off"
                value={isCreate ? String(draft.last_name ?? "") : lastName.draft}
                onChange={(e) => {
                  if (isCreate) setDraft((d) => ({ ...d, last_name: e.target.value }));
                  else lastName.setDraft(e.target.value);
                }}
                onFocus={isCreate ? undefined : lastName.bind.onFocus}
                onBlur={isCreate ? undefined : lastName.bind.onBlur}
                onKeyDown={isCreate ? undefined : lastName.bind.onKeyDown}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Email</span>
              <input
                className="pm-input"
                type="email"
                placeholder="name@example.com"
                autoComplete="off"
                value={isCreate ? String(draft.email ?? "") : email.draft}
                onChange={(e) => {
                  if (isCreate) setDraft((d) => ({ ...d, email: e.target.value }));
                  else email.setDraft(e.target.value);
                }}
                onFocus={isCreate ? undefined : email.bind.onFocus}
                onBlur={isCreate ? undefined : email.bind.onBlur}
                onKeyDown={isCreate ? undefined : email.bind.onKeyDown}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Phone</span>
              <input
                className="pm-input"
                type="text"
                placeholder="(555) 555-5555"
                autoComplete="off"
                value={isCreate ? String(draft.phone ?? "") : phone.draft}
                onChange={(e) => {
                  if (isCreate) setDraft((d) => ({ ...d, phone: e.target.value }));
                  else phone.setDraft(e.target.value);
                }}
                onFocus={isCreate ? undefined : phone.bind.onFocus}
                onBlur={isCreate ? undefined : phone.bind.onBlur}
                onKeyDown={isCreate ? undefined : phone.bind.onKeyDown}
              />
            </label>
          </div>

          <div className="pm-divider-1" role="separator" />

          <div className="pm-grid-2">
            <label className="pm-field">
              <span className="pm-label">Company</span>
              <input
                className="pm-input"
                type="text"
                placeholder="Company name"
                autoComplete="off"
                value={isCreate ? String(draft.company_name ?? "") : companyName.draft}
                onChange={(e) => {
                  if (isCreate) setDraft((d) => ({ ...d, company_name: e.target.value }));
                  else companyName.setDraft(e.target.value);
                }}
                onFocus={isCreate ? undefined : companyName.bind.onFocus}
                onBlur={isCreate ? undefined : companyName.bind.onBlur}
                onKeyDown={isCreate ? undefined : companyName.bind.onKeyDown}
              />
            </label>

            <label className="pm-field">
              <span className="pm-label">Website</span>
              <input
                className="pm-input"
                type="url"
                placeholder="https://example.com"
                autoComplete="off"
                value={isCreate ? String(draft.website ?? "") : website.draft}
                onChange={(e) => {
                  if (isCreate) setDraft((d) => ({ ...d, website: e.target.value }));
                  else website.setDraft(e.target.value);
                }}
                onFocus={isCreate ? undefined : website.bind.onFocus}
                onBlur={isCreate ? undefined : website.bind.onBlur}
                onKeyDown={isCreate ? undefined : website.bind.onKeyDown}
              />
            </label>
          </div>

          <div className="pm-divider-1" role="separator" />

          <div className="pm-grid-2">
            <label className="pm-field">
              <span className="pm-label">Service</span>
              <select
                className="pm-input"
                value={draft.service_category_id ?? ""}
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
                value={draft.budget == null ? "" : String(draft.budget)}
                onChange={(e) =>
                  patch({
                    budget: e.target.value ? Number(e.target.value) : null,
                  })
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

          {isCreate ? (
            <div className="pm-inline-editor__footer" style={{ marginTop: 12 }}>
              <div className="pm-inline-editor__footer__right">
                <button
                  className="pm-create-btn"
                  type="button"
                  onClick={handleCreateDeal}
                  disabled={!String(draft.company_name ?? "").trim()}
                >
                  Create
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* RIGHT COLUMN: Actions */}
        <div className="pm-card__col__2">
          <div className="pm-deal-card__actionsHead">
            <div className="pm-section-label">
              <span className="pm-section-label__text">Actions</span>
            </div>

            <div className="pm-deal-card__action_cycles">
              <button
                type="button"
                className={`pm-action-cycle ${isActive("all")}`}
                onClick={() => setCycle("all")}
                disabled={isCreate}
              >
                All
              </button>
              <button
                type="button"
                className={`pm-action-cycle ${isActive("last")}`}
                onClick={() => setCycle("last")}
                disabled={isCreate}
              >
                Last
              </button>
              <button
                type="button"
                className={`pm-action-cycle ${isActive("next")}`}
                onClick={() => setCycle("next")}
                disabled={isCreate}
              >
                Next
              </button>
            </div>

            <div className="pm-field pm-proposal">
              {proposalHref ? (
                <a className="pm-link" href={proposalHref}>
                  View Proposal
                </a>
              ) : (
                <span>View Proposal</span>
              )}
            </div>
          </div>

          <div className="pm-divider-1" role="separator" />

          {isCreate ? (
            <div className="pm-muted">Create the deal first to add actions.</div>
          ) : (
            <>
              {/* List */}
              {visibleActions.length ? (
                <div className="pm-deal-actionsList">
                  {visibleActions.map((a) => (
                    <ActionItem key={a.id} a={a} />
                  ))}
                </div>
              ) : (
                <div className="pm-muted">
                  {cycle === "all"
                    ? "No actions yet."
                    : cycle === "last"
                    ? "No last action yet."
                    : "No next action yet."}
                </div>
              )}

              <div className="pm-divider-1" role="separator" />

              {/* Create action form (unchanged) */}
              <div className="pm-action-group-wrap">
                <div className="pm-card__row__3">
                  <label className="pm-field">
                    <span className="pm-label">Action</span>
                    <input
                      className="pm-input"
                      type="text"
                      value={action.text}
                      placeholder="Action…"
                      autoComplete="off"
                      onChange={(e) =>
                        setAction((s) => ({ ...s, text: e.target.value }))
                      }
                    />
                  </label>

                  <label className="pm-field">
                    <span className="pm-label">Date</span>
                    <input
                      className="pm-input"
                      type="date"
                      value={action.date}
                      onChange={(e) =>
                        setAction((s) => ({ ...s, date: e.target.value }))
                      }
                    />
                  </label>

                  <label className="pm-field pm-action-status-wrap">
                    <span className="pm-label">Status</span>
                    <input
                      className="pm-input pm-action-status"
                      type="checkbox"
                      checked={action.done}
                      onChange={(e) =>
                        setAction((s) => ({ ...s, done: e.target.checked }))
                      }
                    />
                  </label>
                </div>

                <div className="pm-card__row__4">
                  <label className="pm-field">
                    <span className="pm-label">Notes</span>
                    <textarea
                      className="pm-desc"
                      value={action.notes}
                      placeholder="Notes…"
                      rows={3}
                      onChange={(e) =>
                        setAction((s) => ({ ...s, notes: e.target.value }))
                      }
                    />
                  </label>
                </div>

                <button className="pm-create-btn" type="button" onClick={createAction}>
                  Create
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
