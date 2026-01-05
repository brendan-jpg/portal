"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/lib/auth/logout";

import { SidebarLink } from "./SidebarLink";
import { SidebarDropdown } from "./SidebarDropdown";
import { SidebarDropdownLink } from "./SidebarDropdownLink";
import { useOutsideClick } from "@/components/shared/useOutsideClick";
import Icon from "@/components/ui/icons";

type DropdownKey = "accounting" | "sales" | "client-success" | null;

type Props = {
  roleSlug: string | null;
};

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

export function LeftSidebarClient({ roleSlug }: Props) {
  const pathname = usePathname() || "/";

  const isClient = roleSlug === "client";

  // founders/admins: keep your current behavior
  const routeKey = React.useMemo(
    () => (isClient ? null : getRouteDropdown(pathname)),
    [pathname, isClient]
  );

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
            src="/Peak Logo Icon.png"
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
        <SidebarLink href="/" label="Dashboard" entity="base" icon="none" />

        <div className="sidebar-divider" />

        {isClient ? (
          <>
            {/* Client nav (dashboard is still /) */}
            <SidebarLink href="/seo" label="SEO Data" entity="base" icon="status" />
            <SidebarLink href="/ads" label="Ads Data" entity="base" icon="budget" />

            <SidebarLink href="/projects" label="Projects" entity="project" icon="project" />
            <SidebarLink href="/reports" label="Reports" entity="base" icon="date" />
            <SidebarLink href="/files" label="Files" entity="base" icon="plus" />
            <SidebarLink href="/profile" label="Profile" entity="base" icon="contact" />

            <div className="sidebar-divider" />
          </>
        ) : (
          <>
            {/* Founder nav (your current setup) */}
            <SidebarLink href="/tasks" label="Tasks" entity="task" icon="task" />
            <SidebarLink href="/projects" label="Projects" entity="project" icon="project" />
            <SidebarLink href="/companies" label="Companies" entity="company" icon="company" />
            <SidebarLink href="/contacts" label="Contacts" entity="contact" icon="contact" />
            <SidebarLink href="/team" label="Team" entity="base" icon="team" />

            <div className="sidebar-divider" />
          </>
        )}
      </nav>

      {/* Dropdowns (founder only) */}
      {isClient ? null : (
        <div className="sidebar-section" aria-label="Sections">
                    <SidebarDropdown
            id="client-success"
            label="Client Success"
            open={openKey === "client-success"}
            onToggle={handleToggle}
            entity="base"
          >
            <SidebarDropdownLink href="/retention">
              <span className="sidebar-link-txt">Retention</span>
            </SidebarDropdownLink>

            <SidebarDropdownLink href="/reports">
              <span className="sidebar-link-txt">Reports</span>
            </SidebarDropdownLink>
          </SidebarDropdown>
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
      )}

      {/* Footer */}
      <div className="sidebar-footer">
                <Link className="footer-chip settings" href="/settings">
          <Icon name="settings" className="footer-icon" />
          <span>Settings</span>
        </Link>
        
        <button
          type="button"
          className="footer-chip logout-btn"
          aria-label="Logout"
          onClick={logout}
        >
          <Icon name="logout" className="footer-icon" />
          <span>Logout</span>
        </button>

      </div>
    </aside>
  );
}
