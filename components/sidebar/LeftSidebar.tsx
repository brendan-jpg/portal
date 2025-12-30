"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { SidebarLink } from "./SidebarLink";
import { SidebarDropdown } from "./SidebarDropdown";
import { SidebarDropdownLink } from "./SidebarDropdownLink";
import { useOutsideClick } from "@/components/shared/useOutsideClick";
import Icon from "@/components/ui/icons";

type DropdownKey = "accounting" | "sales" | null;

function normalizePath(p: string) {
  return (p || "/").split("?")[0].replace(/\/+$/, "") || "/";
}

function getRouteDropdown(pathname: string): DropdownKey {
  const p = normalizePath(pathname);

  // Dashboard at root
  if (p === "/") return null;

  // Accounting
  if (p === "/payroll" || p.startsWith("/payroll/")) return "accounting";
  if (p === "/revenue" || p.startsWith("/revenue/")) return "accounting";

  // Sales
  if (p === "/leads" || p.startsWith("/leads/")) return "sales";
  if (p === "/deals" || p.startsWith("/deals/")) return "sales";

  return null;
}

export function LeftSidebar() {
  const pathname = usePathname() || "/";
  const routeKey = React.useMemo(() => getRouteDropdown(pathname), [pathname]);

  // Start with the route group open (if any)
  const [openKey, setOpenKey] = React.useState<DropdownKey>(() => routeKey);

  // Auto-open the group that matches the current route on navigation
  React.useEffect(() => {
    if (routeKey !== null) setOpenKey(routeKey);
    else setOpenKey(null); // close groups on dashboard/root
  }, [routeKey]);

  // Close dropdown when clicking outside the entire sidebar
  const asideRef = React.useRef<HTMLElement | null>(null);
  useOutsideClick(asideRef, () => {
    setOpenKey(null);
  });

  function handleToggle(id: string) {
    const key = id as DropdownKey;
    setOpenKey((prev) => (prev === key ? null : key));
  }

  return (
    <aside ref={asideRef} className="left-sidebar" aria-label="Primary">
      {/* Head */}
      <div className="sidebar-head">
        <Link href="/" className="sidebar-logo" aria-label="Dashboard">
          <Image
            src="/icons/Peak Logo Icon.png"
            alt="Peak"
            width={140}
            height={56}
            priority
            style={{ height: "auto", width: "70px" }}
          />
        </Link>
      </div>

      {/* Primary links */}
      <nav className="sidebar-nav" aria-label="Main">
        {/* Dashboard is now root */}
        <SidebarLink href="/" label="Dashboard" entity="base" icon="none" />

        <div className="sidebar-divider" />

        <SidebarLink href="/tasks" label="Tasks" entity="task" icon="task" />
        <SidebarLink href="/projects" label="Projects" entity="project" icon="project" />
        <SidebarLink href="/companies" label="Companies" entity="company" icon="company" />
        <SidebarLink href="/contacts" label="Contacts" entity="contact" icon="contact" />

        <SidebarLink href="/team" label="Team" entity="base" icon="team" />

        <div className="sidebar-divider" />
      </nav>

      {/* Dropdowns */}
      <div className="sidebar-section" aria-label="Sections">
        <SidebarDropdown
          id="accounting"
          label="Accounting"
          open={openKey === "accounting"}
          onToggle={handleToggle}
          entity="base"
        >
          <SidebarDropdownLink href="/payroll">
            <span className="sidebar-link-txt">Payroll</span>
          </SidebarDropdownLink>

          <SidebarDropdownLink href="/revenue">
            <span className="sidebar-link-txt">Revenue</span>
          </SidebarDropdownLink>
        </SidebarDropdown>

        <SidebarDropdown
          id="sales"
          label="Sales"
          open={openKey === "sales"}
          onToggle={handleToggle}
          entity="base"
        >
          <SidebarDropdownLink href="/leads">
            <span className="sidebar-link-txt">Leads</span>
          </SidebarDropdownLink>

                    <SidebarDropdownLink href="/leads/import">
            <span className="sidebar-link-txt">Import</span>
          </SidebarDropdownLink>

          <SidebarDropdownLink href="/deals">
            <span className="sidebar-link-txt">Deals</span>
          </SidebarDropdownLink>
        </SidebarDropdown>
      </div>

      {/* Footer */}
      <div className="sidebar-footer">
        <Link className="footer-chip settings" href="/settings">
          <Icon name="settings" className="footer-icon" />
          <span>Settings</span>
        </Link>

        <form action="/auth/logout" method="post">
          <button type="submit" className="footer-chip logout-btn" aria-label="Logout">
            <Icon name="logout" className="footer-icon" />
            <span>Logout</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
