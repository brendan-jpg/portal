"use client";

import * as React from "react";

type Props = {
  name:
    | "company"
    | "contact"
    | "project"
    | "task"
    | "team"
    | "budget"
    | "date"
    | "plus"
    | "department"
    | "status";
  className?: string;
};

const ICON_PATHS: Record<Props["name"], string> = {
  company: "/pm-icon-company.svg",
  contact: "/pm-icon-contact.svg",
  project: "/pm-icon-project.svg",
  task: "/pm-icon-task.svg",
  team: "/pm-icon-team-member.svg",
  budget: "/pm-budget.svg",
  date: "/pm-date-icon.svg",
  plus: "/pm-plus-icon.svg",
  department: "/pm-department.svg",
  status: "/pm-status-icon.svg",
};

export default function PmIcon({ name, className = "" }: Props) {
  const [svg, setSvg] = React.useState<string>("");

  React.useEffect(() => {
    fetch(ICON_PATHS[name])
      .then((r) => r.text())
      .then(setSvg);
  }, [name]);

  return (
    <span
      className={`pm-icon ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
