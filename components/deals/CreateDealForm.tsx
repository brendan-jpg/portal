"use client";

import { actionCreateDeal } from "@/app/(app)/deals/actions";

export function CreateDealForm() {
  return (
    <form className="pm-deal-create" action={actionCreateDeal}>
      <input
        name="name"
        className="pm-input"
        placeholder="New deal name…"
        required
      />
      <input
        name="value"
        className="pm-input"
        placeholder="Value (optional)"
        inputMode="numeric"
      />
      <button className="pm-btn" type="submit">
        Add
      </button>
    </form>
  );
}
