"use client";

import * as React from "react";

type IconName =
  | "company"
  | "contact"
  | "project"
  | "task"
  | "team"
  | "budget"
  | "date"
  | "plus"
  | "department"
  | "status"
  | "close"
  | "settings"
  | "logout"
  | "drive"
  | "report"
  | "upload"
  | "edit"
  | "more"
  | "duplicate"
  | "save"
  | "delete"
  | "drag"
  | "caret";

type Props = {
  name: IconName;
  className?: string;
};

const ICON_PATHS: Record<IconName, string> = {
  company: "/icon-company.svg",
  contact: "/icon-contact.svg",
  project: "/icon-project.svg",
  task: "/icon-task.svg",
  team: "/icon-team-member.svg",
  budget: "/budget.svg",
  date: "/date-icon.svg",
  plus: "/plus-icon.svg",
  department: "/department.svg",
  status: "/status-icon.svg",
  caret: "/caret.svg",
  close: "/close.svg",
  settings: "/settings.svg",
  drive: "/drive.svg",
  report: "/report.svg",
  upload: "/upload.svg",
  more: "/more.svg",
  edit: "/edit.svg",
  duplicate: "/duplicate.svg",
  save: "/save.svg",
  delete: "/delete.svg",
  drag: "/drag.svg",
  logout: "/logout.svg",
};

export default function PmIcon({ name, className = "" }: Props) {
  const [svg, setSvg] = React.useState<string>("");

  React.useEffect(() => {
    let isMounted = true;

    fetch(ICON_PATHS[name])
      .then((r) => r.text())
      .then((text) => {
        if (isMounted) setSvg(text);
      })
      .catch(() => {
        if (isMounted) setSvg("");
      });

    return () => {
      isMounted = false;
    };
  }, [name]);

return (
<i dangerouslySetInnerHTML={{ __html: svg }} />
);

}
