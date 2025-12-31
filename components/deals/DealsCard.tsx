"use client";

import * as React from "react";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import Link from "next/link";
import Select from "@/components/ui/Select";
import type { Deal } from "@/lib/deals/types";
import type { DealStage } from "@/lib/deals/stages";
import { getLatestSignedProposalDownload } from "@/lib/deals/deal-proposals/read-actions";
import { DealAction } from "@/lib/deals/deal-actions/types";


export type DealServiceOption = { id: string; label: string };



export type DealActionDraft = {
  text: string;
  date: string; // yyyy-mm-dd
  notes: string;
  done: boolean;
};

type CreateInput = Omit<Deal, "id">;

type Props = {
  deal: Deal;

  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];

  /** actions for this deal */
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
    <div className="deal-action">
      <div className="deal-action__title">
        <span className={done ? "badge is-done" : "badge is-open"}>
          {done ? "Closed" : "Open"}
        </span>
        <span className="deal-action__text">{title || "—"}</span>
      </div>

      {notes ? <div className="deal-action__notes">{notes}</div> : null}
      {date ? <div className="deal-action__date">{date}</div> : null}
    </div>
  );
}

function parseBudgetOrNull(raw: string): number | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function fmtDateTime(v?: string | null) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString();
}

function LockedDealSummary({
  deal,
  serviceOptions,
}: {
  deal: Deal;
  serviceOptions: DealServiceOption[];
}) {
  const [pdf, setPdf] = React.useState<{
    signed_url: string | null;
    created_at: string | null;
  }>({ signed_url: null, created_at: null });

  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const serviceLabel = getServiceLabel(deal.service_category_id ?? null, serviceOptions);
  const budgetLabel = formatMoneyMonthly(deal.budget ?? null);

  React.useEffect(() => {
    let alive = true;

    async function run() {
      setLoading(true);
      setErr(null);
      try {
        const res = await getLatestSignedProposalDownload(deal.id);
        if (!alive) return;
        setPdf({ signed_url: res.signed_url, created_at: res.created_at });
      } catch (e: any) {
        if (!alive) return;
        setErr(e?.message ?? "Failed to load signed proposal.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    }

    run();
    return () => {
      alive = false;
    };
  }, [deal.id]);

  return (
    <div className="card deal-card" data-mode="locked" data-stage={deal.stage ?? ""}>
      <div className="card__row__1">
        <div className="card__title">
          <span className="card__title_kicker">Deal</span>
          <span className="card__title_value">
            {(deal.company_name ?? "—").trim()}
            {serviceLabel ? ` - ${serviceLabel}` : ""}
            {budgetLabel ? ` - ${budgetLabel}` : ""}
          </span>
        </div>

        <div className="field">
          <div className="muted" style={{ textAlign: "right" }}>
            Status: <strong>{(deal.stage ?? "—").toUpperCase()}</strong>
          </div>
        </div>
      </div>

      <div className="card__row__2">
        <div className="card__col__1">
          <div className="grid-2">
            <div className="field">
              <span className="label">Locked</span>
              <div className="input" style={{ display: "flex", alignItems: "center" }}>
                {deal.is_locked ? "Yes" : "—"}
              </div>
            </div>

            <div className="field">
              <span className="label">Locked at</span>
              <div className="input" style={{ display: "flex", alignItems: "center" }}>
                {fmtDateTime(deal.locked_at)}
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ marginTop: 12 }}>
            <div className="field">
              <span className="label">Converted project</span>
              <div className="input" style={{ display: "flex", alignItems: "center" }}>
                {deal.converted_project_id ?? "—"}
              </div>
            </div>

            <div className="field">
              <span className="label">Signed proposal</span>
              <div className="input" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {loading ? (
                  <span className="muted">Loading…</span>
                ) : err ? (
                  <span className="error">{err}</span>
                ) : pdf.signed_url ? (
                  <>
                    <a className="link" href={pdf.signed_url} target="_blank" rel="noreferrer">
                      Download PDF
                    </a>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {pdf.created_at ? `Saved ${fmtDateTime(pdf.created_at)}` : ""}
                    </span>
                  </>
                ) : (
                  <span className="muted">No signed PDF found</span>
                )}
              </div>
            </div>
          </div>

          <div className="divider-1" role="separator" style={{ marginTop: 14 }} />

          <div className="muted">This deal is finalized. Edits are disabled.</div>
        </div>

        <div className="card__col__2">
          <div className="muted">Actions are locked after signature.</div>
        </div>
      </div>
    </div>
  );
}

export default function DealCard({
  deal,
  stageOptions,
  serviceOptions,
  actions = [],
  onPatchDeal,
  onCreateAction,

  mode = "edit",
  onCreateDeal,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onCancelCreate,
}: Props) {
  const isCreate = mode === "create";

  // ✅ REAL SWITCH: if won/locked, show read-only card (edit mode only)
  const locked = !isCreate && (Boolean(deal.is_locked) || deal.stage === "won");
  if (locked) {
    return <LockedDealSummary deal={deal} serviceOptions={serviceOptions} />;
  }

  /**
   * ✅ IMPORTANT:
   * In create mode we must initialize the draft from the provided `deal` prop,
   * so CreateDealInline can prefill fields (e.g., from a Lead conversion).
   */
  const [draft, setDraft] = React.useState<Deal>(() => deal);

  /**
   * Keep draft synced:
   * - edit mode: selected deal changes
   * - create mode: upstream `deal` prop changes (e.g., convert_lead changes)
   */
  React.useEffect(() => {
    setDraft(deal);
  }, [deal]);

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

  // ✅ Budget: numeric input (string draft, numeric commit)
  const budget = useInlineDraft<string>({
    value: isCreate ? String(draft.budget ?? "") : String(deal.budget ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      onPatchDeal?.(deal.id, { budget: parseBudgetOrNull(next) });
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
    cycle === "all"
      ? allSorted
      : cycle === "last"
      ? last
        ? [last]
        : []
      : next
      ? [next]
      : [];

  const isActive = (k: ActionCycle) => (cycle === k ? "is-active" : "");

  return (
    <div
      className="card deal-card inline-editor"
      data-post={isCreate ? "draft" : deal.id}
      data-stage={draft.stage ?? ""}
      data-mode={isCreate ? "create" : "edit"}
    >
      {/* ROW 1: Header / Title + Stage */}
      <div className="card__row__1">
        <div className="card__title">
          <span className="card__title_kicker">{isCreate ? "New Deal" : "Deal"}</span>
          <span className="card__title_value">
            {titleLine || (isCreate ? "Fill out the fields below…" : "—")}
          </span>
        </div>

        <div className="field">
          <Select
            value={(draft.stage ?? null) as string | null}
            options={stageOptions.map((opt) => ({ value: opt.value, label: opt.label }))}
            onChange={(next) => patch({ stage: (next || null) as DealStage | null })}
          />
        </div>
      </div>

      {/* BODY ROW: 2-column layout */}
      <div className="card__row__2">
        {/* LEFT COLUMN: Deal fields */}
        <div className="card__col__1">
          <div className="grid-2">
            <label className="field">
              <span className="label">First name</span>
              <input
                className="input"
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

            <label className="field">
              <span className="label">Last name</span>
              <input
                className="input"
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

            <label className="field">
              <span className="label">Email</span>
              <input
                className="input"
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

            <label className="field">
              <span className="label">Phone</span>
              <input
                className="input"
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

          <div className="divider-1" role="separator" />

          <div className="grid-2">
            <label className="field">
              <span className="label">Company</span>
              <input
                className="input"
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

            <label className="field">
              <span className="label">Website</span>
              <input
                className="input"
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

          <div className="divider-1" role="separator" />

          <div className="grid-2">
            <label className="field">
              <span className="label">Service</span>
              <Select
                value={draft.service_category_id ?? null}
                options={serviceOptions.map((opt) => ({ value: opt.id, label: opt.label }))}
                placeholder="—"
                onChange={(next) => patch({ service_category_id: next })}
              />
            </label>

            <label className="field">
              <span className="label">Budget</span>
              <input
                className="input"
                type="number"
                inputMode="numeric"
                min={0}
                step={100}
                placeholder="0"
                value={isCreate ? String(draft.budget ?? "") : budget.draft}
                onChange={(e) => {
                  const v = e.target.value;
                  if (isCreate) setDraft((d) => ({ ...d, budget: parseBudgetOrNull(v) }));
                  else budget.setDraft(v);
                }}
                onFocus={isCreate ? undefined : budget.bind.onFocus}
                onBlur={isCreate ? undefined : budget.bind.onBlur}
                onKeyDown={isCreate ? undefined : budget.bind.onKeyDown}
              />
            </label>
          </div>

          {isCreate ? (
            <div className="inline-editor__footer" style={{ marginTop: 12 }}>
              <div className="inline-editor__footer__right">
                <button
                  className="create-btn"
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
        <div className="card__col__2">
          <div className="deal-card__actionsHead">
            <div className="section-label">
              <span className="section-label__text">Actions</span>
            </div>

            <div className="deal-card__action_cycles">
              <button
                type="button"
                className={`action-cycle ${isActive("all")}`}
                onClick={() => setCycle("all")}
                disabled={isCreate}
              >
                All
              </button>
              <button
                type="button"
                className={`action-cycle ${isActive("last")}`}
                onClick={() => setCycle("last")}
                disabled={isCreate}
              >
                Last
              </button>
              <button
                type="button"
                className={`action-cycle ${isActive("next")}`}
                onClick={() => setCycle("next")}
                disabled={isCreate}
              >
                Next
              </button>
            </div>

            <div className="field proposal">
              {!isCreate ? (
                <Link className="link" href={`/deals/${deal.id}`}>
                  Build Proposal
                </Link>
              ) : (
                <span>Build Proposal</span>
              )}
            </div>
          </div>

          <div className="divider-1" role="separator" />

          {isCreate ? (
            <div className="muted">Create the deal first to add actions.</div>
          ) : (
            <>
              {/* List */}
              {visibleActions.length ? (
                <div className="deal-actionsList">
                  {visibleActions.map((a) => (
                    <ActionItem key={a.id} a={a} />
                  ))}
                </div>
              ) : (
                <div className="muted">
                  {cycle === "all"
                    ? "No actions yet."
                    : cycle === "last"
                    ? "No last action yet."
                    : "No next action yet."}
                </div>
              )}

              <div className="divider-1" role="separator" />

              {/* Create action form */}
              <div className="action-group-wrap">
                <div className="card__row__3">
                  <label className="field">
                    <span className="label">Action</span>
                    <input
                      className="input"
                      type="text"
                      value={action.text}
                      placeholder="Action…"
                      autoComplete="off"
                      onChange={(e) => setAction((s) => ({ ...s, text: e.target.value }))}
                    />
                  </label>

                  <label className="field">
                    <span className="label">Date</span>
                    <input
                      className="input"
                      type="date"
                      value={action.date}
                      onChange={(e) => setAction((s) => ({ ...s, date: e.target.value }))}
                    />
                  </label>

                  <label className="field action-status-wrap">
                    <span className="label">Status</span>
                    <input
                      className="input action-status"
                      type="checkbox"
                      checked={action.done}
                      onChange={(e) => setAction((s) => ({ ...s, done: e.target.checked }))}
                    />
                  </label>
                </div>

                <div className="card__row__4">
                  <label className="field">
                    <span className="label">Notes</span>
                    <textarea
                      className="desc"
                      value={action.notes}
                      placeholder="Notes…"
                      rows={3}
                      onChange={(e) => setAction((s) => ({ ...s, notes: e.target.value }))}
                    />
                  </label>
                </div>

                <button className="create-btn" type="button" onClick={createAction}>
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
