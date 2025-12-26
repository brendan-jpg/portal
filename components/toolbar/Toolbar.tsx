"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import { useToolbar } from "./ToolbarContext";
import Icon from "@/components/ui/icons";

import {
  ToolbarNotifications,
  type ToolbarNotification,
} from "./right/ToolbarNotifications";
import { ToolbarProfile } from "./right/ToolbarProfile";

type Entity = "company" | "contact" | "project" | "task" | "team" | "lead" | "base";

const ENTITY_ICON: Record<Entity, React.ComponentProps<typeof Icon>["name"]> = {
  company: "company",
  contact: "contact",
  project: "project",
  task: "task",
  team: "team",
  lead: "contact",
  base: "status",
};

type ToolbarRouteMeta = {
  entity: Entity;
  title: string;
};

function routeMeta(pathname: string): ToolbarRouteMeta {
  const p = (pathname || "/").split("?")[0].replace(/\/+$/, "") || "/";

  if (p === "/" || p === "") return { entity: "base", title: "Dashboard" };

  if (p.startsWith("/tasks")) return { entity: "task", title: "Tasks" };
  if (p.startsWith("/projects")) return { entity: "project", title: "Projects" };

  if (p.startsWith("/companies")) return { entity: "company", title: "Companies" };
  if (p.startsWith("/contacts")) return { entity: "contact", title: "Contacts" };

  if (p.startsWith("/team")) return { entity: "team", title: "Team" };

  if (p.startsWith("/leads")) return { entity: "lead", title: "Leads" };
  if (p.startsWith("/deals")) return { entity: "base", title: "Deals" };

  if (p.startsWith("/revenue")) return { entity: "base", title: "Revenue" };
  if (p.startsWith("/payroll")) return { entity: "base", title: "Payroll" };

  if (p.startsWith("/profile")) return { entity: "base", title: "Profile" };
  if (p.startsWith("/notifications"))
    return { entity: "base", title: "Notifications" };

  return { entity: "base", title: "Page" };
}

export function Toolbar() {
  const pathname = usePathname();
  const { left, right } = useToolbar();

  const meta = React.useMemo(() => routeMeta(pathname), [pathname]);

  // TODO: replace with your actual auth user when wired
  const user = {
    firstName: "Brendan",
    lastName: "McNulty",
    email: "brendan@mcnultymarketing.com",
    avatarUrl: null as string | null,
  };

  // TODO: wire real notifications
  const notifications: ToolbarNotification[] = [];

  return (
    <div className="toolbar" data-entity={meta.entity}>
      <div className="toolbar__left">
        {left ?? (
          <div className="toolbar-title">
            <span className="toolbar-title__icon" aria-hidden="true">
              <Icon name={ENTITY_ICON[meta.entity]} />
            </span>

            <div className="toolbar-title__text">
              <div className="toolbar-title__main">{meta.title}</div>
            </div>
          </div>
        )}
      </div>

      <div className="toolbar__right">
        {right ? <div className="toolbar__extras">{right}</div> : null}

        <ToolbarNotifications items={notifications} />
        <ToolbarProfile
          firstName={user.firstName}
          lastName={user.lastName}
          email={user.email}
          avatarUrl={user.avatarUrl}
        />
      </div>
    </div>
  );
}
