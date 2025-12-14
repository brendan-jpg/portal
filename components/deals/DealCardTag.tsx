"use client";

import type { Deal } from "@/lib/deals/types";

export function DealCardTag({ deal }: { deal: Deal }) {
  return (
    <button
      className="pm-deal-tag"
      data-post={deal.id}
      data-stage={deal.stage}
      data-budget={deal.budget ?? 0}
      type="button"
    >
      {deal.title}
    </button>
  );
}
