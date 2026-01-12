"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ToolbarLeft } from "./ToolbarLeft";
import { ToolbarTitle } from "./ToolbarTitle";
import { useToolbar } from "../ToolbarContext";
import type { Entity } from "./ToolbarTitle";

type Resolved = { entity: Entity; title: string };

function titleCase(s: string) {
  return s
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function isUuid(v: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    v
  );
}

function sectionToEntity(section: string): Entity {
  switch (section) {
    case "companies":
      return "company";
    case "contacts":
      return "contact";
    case "projects":
      return "project";
    case "tasks":
      return "task";
    case "team":
      return "team";
    case "leads":
      return "lead";
    default:
      return "base";
  }
}

function defaultForPath(pathname: string): Resolved {
  const segs = pathname.split("?")[0].split("#")[0].split("/").filter(Boolean);
  if (segs.length === 0) return { entity: "base", title: "Dashboard" };

  const section = segs[0];
  const entity = sectionToEntity(section);

  const listTitleMap: Record<string, string> = {
    companies: "Companies",
    contacts: "Contacts",
    projects: "Projects",
    tasks: "Tasks",
    team: "Team",
    leads: "Leads",
    notifications: "Notifications",
    settings: "Settings",
  };

  const title = listTitleMap[section] ?? titleCase(section);
  return { entity, title };
}

export default function ToolbarAutoTitleInjector() {
  const pathname = usePathname() ?? "/";
  const { leftInline } = useToolbar();

  const [resolved, setResolved] = React.useState<Resolved>(() =>
    defaultForPath(pathname)
  );

  React.useEffect(() => {
    let cancelled = false;

    const segs = pathname.split("?")[0].split("#")[0].split("/").filter(Boolean);
    const section = segs[0] ?? "";
    const id = segs[1] ?? "";

    const base = defaultForPath(pathname);
    setResolved(base);

    if (section && id && isUuid(id)) {
      (async () => {
        try {
          const res = await fetch(
            `/api/toolbar/title?section=${encodeURIComponent(
              section
            )}&id=${encodeURIComponent(id)}`,
            { cache: "no-store" }
          );

          if (!res.ok) return;

          const json = (await res.json()) as Partial<Resolved>;
          const entity = (json.entity ?? base.entity) as Entity;
          const title = String(json.title ?? "").trim();

          if (!cancelled && title) {
            setResolved({ entity, title });
          }
        } catch {
          // ignore
        }
      })();
    }

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  /**
   * ✅ Stable injected node
   * ✅ Explicit column structure
   * ❌ No wrapper row div
   */
  const injectedLeft = React.useMemo(() => {
    return (
      <>
        <div className="toolbar-left-col-1">
          <ToolbarTitle entity={resolved.entity} title={resolved.title} />
        </div>

        {leftInline ? (
          <div className="toolbar-left-col-2">{leftInline}</div>
        ) : null}
      </>
    );
  }, [resolved.entity, resolved.title, leftInline]);

  return <ToolbarLeft>{injectedLeft}</ToolbarLeft>;
}
