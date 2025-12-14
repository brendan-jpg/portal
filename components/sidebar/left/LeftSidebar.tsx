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
            style={{ height: "auto", width: "70px" }} // matches your Bricks class width=70
          />
        </Link>
      </div>

      {/* Primary links */}
      <nav className="pm-sidebar-nav" aria-label="Main">
        <SidebarLink href="/" label="Dashboard" postType="base" icon="none" />
        <div className="pm-sidebar-divider" />
        <SidebarLink href="/tasks" label="Tasks" postType="task" icon="none" />
        <SidebarLink href="/projects" label="Projects" postType="project" icon="none" />
        <SidebarLink href="/companies" label="Companies" postType="company" icon="none" />
        <SidebarLink href="/contacts" label="Contacts" postType="contact" icon="none" />
        <SidebarLink href="/team" label="Team" postType="base" icon="none" />
      </nav>

      {/* Dropdowns */}
      <div className="pm-sidebar-section">
        <SidebarDropdown label="Accounting" postType="base">
          <Link className="sidebar-dropdown-link" href="/payroll">
            <span className="sidebar-link-txt">Payroll</span>
          </Link>
          <Link className="sidebar-dropdown-link" href="/revenue">
            <span className="sidebar-link-txt">Revenue</span>
          </Link>
        </SidebarDropdown>

        <SidebarDropdown label="Sales" postType="base">
          <Link className="sidebar-dropdown-link" href="/deals">
            <span className="sidebar-link-txt">Deals</span>
          </Link>
        </SidebarDropdown>
      </div>

      {/* Footer */}
      <div className="pm-sidebar-footer">
        <Link className="pm-profile-chip" href="/profile">
          {/* you can swap for an icon later */}
          <span>Profile</span>
        </Link>

        {/* Logout will be wired next (Supabase signOut). Placeholder button for now */}
        <form action="/auth/logout" method="post">
          <button type="submit" className="pm-logout-btn">
            Logout
          </button>
        </form>
      </div>
    </aside>
  );
}
