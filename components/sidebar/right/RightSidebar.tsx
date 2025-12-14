"use client";

import { usePathname } from "next/navigation";
import { RevenueModule } from "./modules/RevenueModule";
import DealsModule from "./modules/DealsModule";
import { PayrollModule } from "./modules/PayrollModule";

function isRoute(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(base + "/");
}

export function RightSidebar() {
  const pathname = usePathname();

  const showRevenue = isRoute(pathname, "/revenue");
  const showDeals = isRoute(pathname, "/deals");
  const showPayroll = isRoute(pathname, "/payroll");

  return (
    <aside className="right-sidebar" aria-label="Context sidebar">
      {showRevenue && <RevenueModule />}
      {showDeals && <DealsModule />}
      {showPayroll && <PayrollModule />}

      {!showRevenue && !showDeals && !showPayroll && (
        <div className="pm-muted pm-sm">No sidebar module for this page.</div>
      )}
    </aside>
  );
}
