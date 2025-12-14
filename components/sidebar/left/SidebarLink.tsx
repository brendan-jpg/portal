"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
  href: string;
  label: string;
  postType: "task" | "company" | "project" | "contact" | "base" | "deal";
  icon?: "none";
};

export function SidebarLink({ href, label, postType }: Props) {
  const pathname = usePathname();
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      className={`sidebar-link ${isActive ? "is-active" : ""}`}
      data-post-type={postType}
      aria-current={isActive ? "page" : undefined}
    >
      {/* icon slot later */}
      <span className="sidebar-link-txt">{label}</span>
    </Link>
  );
}
