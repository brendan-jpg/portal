"use client";

import * as React from "react";
import ArchiveIntro from "../archive/ArchiveIntro";
import LeadsFilters, { type LeadUpdatedKey } from "@/components/leads/LeadsFilters";
import LeadsListClient from "@/components/leads/LeadsListClient";

type LeadRow = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  status: string;
  owner_user_id: string | null;
  last_contacted_at: string | null;
  last_inbound_at: string | null;
  created_at: string;
  updated_at: string;
  convo?: {
    id: string;
    last_message_at: string | null;
    last_message_preview: string | null;
  } | null;
};

type Option = { id: string; label: string };

function safeDate(v: string | null | undefined) {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function startOfThisMonth(now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}
function startOfLastMonth(now: Date) {
  return new Date(now.getFullYear(), now.getMonth() - 1, 1);
}
function startOfThisYear(now: Date) {
  return new Date(now.getFullYear(), 0, 1);
}

export default function LeadsPageClient({
  leads,
  ownerOptions,
}: {
  leads: LeadRow[];
  ownerOptions: Option[];
}) {
  const [q, setQ] = React.useState("");
  const [statusVal, setStatusVal] = React.useState("all");
  const [ownerId, setOwnerId] = React.useState("all");
  const [updatedKey, setUpdatedKey] = React.useState<LeadUpdatedKey>("all");

  const statusOptions = React.useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => set.add(String(l.status ?? "")));
    return Array.from(set).filter(Boolean);
  }, [leads]);

  function onClear() {
    setQ("");
    setStatusVal("all");
    setOwnerId("all");
    setUpdatedKey("all");
  }

  const filtered = React.useMemo(() => {
    const now = new Date();
    const qq = q.trim().toLowerCase();

    let minUpdated: Date | null = null;
    let maxUpdated: Date | null = null;

    if (updatedKey === "this_month") {
      minUpdated = startOfThisMonth(now);
    } else if (updatedKey === "last_month") {
      minUpdated = startOfLastMonth(now);
      maxUpdated = startOfThisMonth(now);
    } else if (updatedKey === "this_year") {
      minUpdated = startOfThisYear(now);
    }

    let rows = leads.filter((l) => {
      // status
      if (statusVal !== "all" && String(l.status) !== statusVal) return false;

      // owner
      if (ownerId !== "all") {
        if (ownerId === "unassigned") {
          if (l.owner_user_id != null) return false;
        } else {
          if (String(l.owner_user_id ?? "") !== ownerId) return false;
        }
      }

      // updated range
      if (minUpdated || maxUpdated) {
        const upd = safeDate(l.updated_at);
        if (!upd) return false;
        if (minUpdated && upd < minUpdated) return false;
        if (maxUpdated && upd >= maxUpdated) return false;
      }

      // search
      if (!qq) return true;

      const hay = [
        l.email,
        l.first_name ?? "",
        l.last_name ?? "",
        l.company_name ?? "",
        l.phone ?? "",
        l.convo?.last_message_preview ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return hay.includes(qq);
    });

    // sort overrides
    if (updatedKey === "updated_asc" || updatedKey === "updated_desc") {
      rows = [...rows].sort((a, b) => {
        const ad = safeDate(a.updated_at)?.getTime() ?? 0;
        const bd = safeDate(b.updated_at)?.getTime() ?? 0;
        return updatedKey === "updated_asc" ? ad - bd : bd - ad;
      });
    }

    return rows;
  }, [leads, q, statusVal, ownerId, updatedKey]);

  const ownerFilterOptions = React.useMemo<Option[]>(() => {
    return [{ id: "unassigned", label: "Unassigned" }, ...ownerOptions];
  }, [ownerOptions]);

  return (
    <div className="pm-container">
      <ArchiveIntro
        entity="lead"
        title="Leads"
        center={
          <>
            <LeadsFilters
              statusVal={statusVal}
              onStatusChange={setStatusVal}
              statusOptions={statusOptions}
              ownerId={ownerId}
              onOwnerChange={setOwnerId}
              ownerOptions={ownerFilterOptions}
              updatedKey={updatedKey}
              onUpdatedChange={setUpdatedKey}
              onClear={onClear}
            />
          </>
        }
        right={<div className="pm-muted">{filtered.length} leads</div>}
      />

      <LeadsListClient leads={filtered} />
    </div>
  );
}
