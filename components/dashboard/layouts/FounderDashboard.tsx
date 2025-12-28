// components/dashboard/layouts/FounderDashboard.tsx
import * as React from "react";

import FounderSalesModule from "@/components/dashboard/founder/FounderSalesModule";
import FounderFulfillmentModule from "@/components/dashboard/founder/FounderFulfillmentModule";
import FounderFinanceModule from "@/components/dashboard/founder/FounderFinanceModule";
import FounderHRModule from "@/components/dashboard/founder/FounderHRModule";

export default async function FounderDashboard() {
  return (
    <div className="page-grid" data-entity="base">
      {/* LEFT COLUMN */}
      <div className="page-main">
        <div className="card-grid">
          <FounderSalesModule />
          <FounderFulfillmentModule />
        </div>
      </div>

      {/* RIGHT COLUMN */}
      <div className="page-side">
          <FounderFinanceModule />
          <FounderHRModule />
        </div>
    </div>
  );
}
