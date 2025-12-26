"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/ui/icons";

// what your accent CSS expects
type SidebarEntity = "base" | "task" | "project" | "company" | "contact";

// what your Icon component supports (NO "base")
type SidebarIcon =
  | "none"
  | "task"
  | "project"
  | "company"
  | "contact"
  | "team"
  | "status"
  | "budget"
  | "date"
  | "plus"
  | "department"
  | "settings"
  | "logout";


type Props = {
  href: string;
  label: string;
  entity: SidebarEntity;
  icon?: SidebarIcon;
};

export function SidebarLink({ href, label, entity, icon = "none" }: Props) {
  const pathname = usePathname();
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      className={`sidebar-link ${isActive ? "is-active" : ""}`}
      data-entity={entity}
      aria-current={isActive ? "page" : undefined}
    >
      {icon !== "none" && <Icon name={icon} className="sidebar-icon" />}
      <span className="sidebar-link-txt">{label}</span>
    </Link>
  );
}
