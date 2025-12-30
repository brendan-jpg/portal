"use client";

import * as React from "react";
import Select from "@/components/ui/Select";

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

type CreateInput = Omit<Deal, "id">;

type Props = {
  stageOptions: { value: DealStage; label: string }[];
  serviceOptions: DealServiceOption[];
  budgetOptions: DealBudgetOption[];

  onCreateDeal: (input: CreateInput) => void | Promise<void>;
  initialDeal?: Partial<Omit<Deal, "id">>;
};

function getStageLabel(stage: DealStage | null | undefined, options: { value: DealStage; label: string }[]) {
  if (!stage) return "";
  return options.find((o) => o.value === stage)?.label ?? "";
}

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

const EMPTY_DEAL: Omit<Deal, "id"> = {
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

export default function NewDealCard({
  stageOptions,
  serviceOptions,
  budgetOptions,
  onCreateDeal,
  initialDeal,
}: Props) {
  const [draft, setDraft] = React.useState<Omit<Deal, "id">>(() => ({
    ...EMPTY_DEAL,
    ...(initialDeal ?? {}),
  }));

  React.useEffect(() => {
    setDraft((prev) => ({ ...EMPTY_DEAL, ...prev, ...(initialDeal ?? {}) }));
  }, [initialDeal]);

  function patch(update: Partial<Omit<Deal, "id">>) {
    setDraft((d) => ({ ...d, ...update }));
  }

  async function handleCreateDeal() {
    if (!draft.company_name?.trim()) return;
    await onCreateDeal(draft);
  }

  return (
    <div className="deal-card" data-stage={draft.stage ?? "discovery"}>
      <div className="deal-card__main">

        {/* Contact Info */}
        <div className="grid-2">
          <label className="field">
            <span className="label">First Name</span>
            <input
              className="input"
              type="text"
              placeholder="First name"
              autoComplete="off"
              value={draft.first_name ?? ""}
              onChange={(e) => patch({ first_name: e.target.value })}
            />
          </label>

          <label className="field">
            <span className="label">Last Name</span>
            <input
              className="input"
              type="text"
              placeholder="Last name"
              autoComplete="off"
              value={draft.last_name ?? ""}
              onChange={(e) => patch({ last_name: e.target.value })}
            />
          </label>
        </div>

        <div className="grid-2">
          <label className="field">
            <span className="label">Email</span>
            <input
              className="input"
              type="email"
              placeholder="name@example.com"
              autoComplete="off"
              value={draft.email ?? ""}
              onChange={(e) => patch({ email: e.target.value })}
            />
          </label>

          <label className="field">
            <span className="label">Phone</span>
            <input
              className="input"
              type="text"
              placeholder="(555) 555-5555"
              autoComplete="off"
              value={draft.phone ?? ""}
              onChange={(e) => patch({ phone: e.target.value })}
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
              value={draft.company_name ?? ""}
              onChange={(e) => patch({ company_name: e.target.value })}
            />
          </label>

          <label className="field">
            <span className="label">Website</span>
            <input
              className="input"
              type="url"
              placeholder="https://example.com"
              autoComplete="off"
              value={draft.website ?? ""}
              onChange={(e) => patch({ website: e.target.value })}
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

          <div className="field">
            <span className="label">Budget (monthly)</span>
            <div className="input" style={{ display: "flex", alignItems: "center", color: "var(--text-muted)" }}>
              {formatMoneyMonthly(draft.budget) || "—"}
            </div>
          </div>
        </div>

        <button
          className="create-btn"
          type="button"
          onClick={handleCreateDeal}
          disabled={!draft.company_name?.trim()}
        >
          Create Deal
        </button>
      </div>
    </div>
  );
}