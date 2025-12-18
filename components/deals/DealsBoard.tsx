"use client";

import * as React from "react";
import { DEAL_STAGES } from "@/lib/deals/stages";
import type { DealStage } from "@/lib/deals/stages";
import type { Deal } from "@/lib/deals/types";
import DealsColumn from "./DealsColumn";

type DealsByStage = Partial<Record<DealStage, Deal[]>>;

type Props = {
  dealsByStage: DealsByStage;
  onDealClick?: (deal: Deal) => void;
};

export default function DealsBoard({ dealsByStage, onDealClick }: Props) {
  return (
    <div className="pm-deals__grid">
      {DEAL_STAGES.map((s) => (
        <DealsColumn
          key={s.key}
          stage={s.key}
          deals={dealsByStage[s.key] ?? []}
          onDealClick={onDealClick}
        />
      ))}
    </div>
  );
}
