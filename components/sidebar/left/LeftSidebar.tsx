import Image from "next/image";
import Link from "next/link";
import { SidebarLink } from "./SidebarLink";
import { SidebarDropdown } from "./SidebarDropdown";

export function LeftSidebar() {
  return (
    <aside className="left-sidebar" aria-label="Primary">
      {/* Head */}
      <div className="pm-sidebar-head">
        <Link href="/" className="pm-sidebar-logo" aria-label="Dashboard">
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
      <nav className="pm-sidebar-nav" aria-label="Main">
        <SidebarLink href="/" label="Dashboard" entity="base" icon="none" />

        <div className="pm-sidebar-divider" />

        <SidebarLink href="/tasks" label="Tasks" entity="task" icon="task" />
        <SidebarLink href="/projects" label="Projects" entity="project" icon="project" />
        <SidebarLink href="/companies" label="Companies" entity="company" icon="company" />
        <SidebarLink href="/contacts" label="Contacts" entity="contact" icon="contact" />

        {/* Team uses base */}
        <SidebarLink href="/team" label="Team" entity="base" icon="team" />

        <div className="pm-sidebar-divider" />
      </nav>

      {/* Dropdowns */}
      <div className="pm-sidebar-section">
        <SidebarDropdown label="Accounting">
          <Link className="sidebar-dropdown-link" href="/payroll">
            <span className="sidebar-link-txt">Payroll</span>
          </Link>
          <Link className="sidebar-dropdown-link" href="/revenue">
            <span className="sidebar-link-txt">Revenue</span>
          </Link>
        </SidebarDropdown>

        <SidebarDropdown label="Sales">
          <Link className="sidebar-dropdown-link" href="/leads">
            <span className="sidebar-link-txt">Leads</span>
          </Link>
          <Link className="sidebar-dropdown-link" href="/deals">
            <span className="sidebar-link-txt">Deals</span>
          </Link>
        </SidebarDropdown>
      </div>

      {/* Footer */}
      <div className="pm-sidebar-footer">
        <Link className="pm-profile-chip" href="/profile">
          <span>Profile</span>
        </Link>

        <form action="/auth/logout" method="post">
          <button type="submit" className="pm-logout-btn">
            Logout
          </button>
        </form>
      </div>
    </aside>
  );
}

