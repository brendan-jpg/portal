// components/dashboard/layouts/FounderDashboard.tsx
import * as React from "react";

import FounderSalesModule from "@/components/dashboard/founder/FounderSalesModule";
import FounderServiceModule from "@/components/dashboard/founder/FounderServiceModule";
import FounderFinanceModule from "@/components/dashboard/founder/FounderFinanceModule";
import FounderHRModule from "@/components/dashboard/founder/FounderHRModule";
import NotificationsModule from "../NotificationsModule";

export default async function FounderDashboard() {
  return (
    <div className="page-grid" data-entity="base">
      {/* LEFT COLUMN */}
      <div className="page-main">
        <div className="modules-grid">
          <FounderSalesModule />
          <FounderServiceModule />
          <FounderFinanceModule />
          <FounderHRModule />
        </div>
      </div>

      {/* RIGHT COLUMN */}
      <div className="page-side">
        <NotificationsModule />
      </div>
    </div>
  );
}