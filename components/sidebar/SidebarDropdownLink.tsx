"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
  href: string;
  children: React.ReactNode;
  className?: string;
};

function normalizePath(p: string) {
  return (p || "/").split("?")[0].replace(/\/+$/, "") || "/";
}

export function SidebarDropdownLink({ href, children, className = "" }: Props) {
  const pathname = usePathname() || "/";
  const isActive = normalizePath(pathname) === normalizePath(href);

  return (
    <Link
      href={href}
      className={`sidebar-dropdown-link ${className}`.trim()}
      aria-current={isActive ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
