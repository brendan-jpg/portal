"use client";

import * as React from "react";
import { DEAL_STAGES } from "@/lib/deals/stages";
import type { DealStage } from "@/lib/deals/stages";
import type { Deal, CreateDealInput } from "@/lib/deals/types";
import DealsColumn from "./DealsColumn";
import CreateDealForm from "./CreateDealForm";

type DealsByStage = Partial<Record<DealStage, Deal[]>>;

type Props = {
  dealsByStage: DealsByStage;
  title?: string;
  onDealClick?: (deal: Deal) => void;
  onCreateDeal?: (input: CreateDealInput) => Promise<void>;
};

export default function DealsBoard({
  dealsByStage,
  title = "Deals",
  onDealClick,
  onCreateDeal,
}: Props) {
  const [showCreate, setShowCreate] = React.useState(false);

  function toggleCreate() {
    setShowCreate((v) => !v);
  }

  function handleCreate(input: CreateDealInput) {
    if (!onCreateDeal) return;
    return onCreateDeal(input).then(() => {
      setShowCreate(false);
    });
  }

  return (
    <section className="pm-section">
      <div className="pm-container pm-deals__head">
        <h1 className="pm-h1">{title}</h1>

        {/* Create form (hidden by default) */}
        {showCreate && (
          <div className="pm-deal-create-wrap">
            <CreateDealForm
              onCreate={handleCreate}
              defaultStage={DEAL_STAGES[0].key}
            />
          </div>
        )}

        <button
          type="button"
          className="pm-new-btn"
          onClick={toggleCreate}
          aria-label={showCreate ? "Close create deal" : "Create new deal"}
          title={showCreate ? "Close" : "Create new deal"}
        >
          <svg
            width="25"
            height="25"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
        </button>
      </div>

      <div className="pm-container pm-deals__grid">
        {DEAL_STAGES.map((s) => (
          <DealsColumn
            key={s.key}
            stage={s.key}
            deals={dealsByStage[s.key] ?? []}
            onDealClick={onDealClick}
          />
        ))}
      </div>
    </section>
  );
}
