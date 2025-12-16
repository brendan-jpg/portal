"use client";

import * as React from "react";
import { useMemo, useState, useTransition } from "react";
import { DEAL_STAGES } from "@/lib/deals/stages";
import type { DealStage } from "@/lib/deals/stages";
import type { CreateDealInput } from "@/lib/deals/types";

type Props = {
  onCreate?: (input: CreateDealInput) => Promise<void> | void;
  defaultStage?: DealStage;
};

export default function CreateDealForm({ onCreate, defaultStage = "discovery" }: Props) {
  const [pending, startTransition] = useTransition();

  const [companyName, setCompanyName] = useState("");
  const [budget, setBudget] = useState<string>("");
  const [stage, setStage] = useState<DealStage>(defaultStage);

  const canSubmit = useMemo(
    () => companyName.trim().length > 0 && !pending,
    [companyName, pending]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    const cleanedCompanyName = companyName.trim();
    const cleanedBudget =
      budget.trim() === "" ? null : Number.isFinite(Number(budget)) ? Number(budget) : null;

    const payload: CreateDealInput = {
      company_name: cleanedCompanyName,
      budget: cleanedBudget,
      stage,
    };

    startTransition(async () => {
      await onCreate?.(payload);

      // reset after success (you can change this if you want to keep stage)
      setCompanyName("");
      setBudget("");
      setStage(defaultStage);
    });
  }

  return (
    <form className="pm-deal-create" onSubmit={handleSubmit}>
      <input
        className="pm-btn"
        style={{ cursor: "text" }}
        type="text"
        value={companyName}
        onChange={(e) => setCompanyName(e.target.value)}
        placeholder="Company name"
        aria-label="Company name"
      />

      <input
        className="pm-btn"
        style={{ cursor: "text", width: 130 }}
        type="number"
        inputMode="numeric"
        value={budget}
        onChange={(e) => setBudget(e.target.value)}
        placeholder="Budget"
        aria-label="Budget"
      />

      <select
        className="pm-btn"
        value={stage}
        onChange={(e) => setStage(e.target.value as DealStage)}
        aria-label="Deal stage"
      >
        {DEAL_STAGES.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>

      <button className="pm-btn" type="submit" disabled={!canSubmit}>
        {pending ? "Creating…" : "Create"}
      </button>
    </form>
  );
}
