"use client";

import * as React from "react";

export default function PmFiltersReset({
  onReset,
  label = "Clear",
}: {
  onReset: () => void;
  label?: string;
}) {
  return (
    <button type="button" className="pm-filters-reset" onClick={onReset}>
      {label} <span aria-hidden="true">×</span>
    </button>
  );
}
