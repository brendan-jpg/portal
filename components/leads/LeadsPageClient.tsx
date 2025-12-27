// components/leads/LeadsPageClient.tsx
"use client";

import * as React from "react";
import PageIntro from "@/components/page/PageIntro";
import LeadsFilters from "@/components/leads/LeadsFilters";
import LeadsListClient from "@/components/leads/LeadsListClient";
import LeadEmailModal from "@/components/leads/LeadEmailModal";
import CreateLeadInline from "@/components/leads/CreateLeadInline";
import { createLead } from "@/lib/leads/actions";
import Icon from "@/components/ui/icons";

type LeadRow = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  website: string | null;
  status: string;
  owner_user_id: string | null;
  notes: string | null;
  last_contacted_at: string | null;
  last_inbound_at: string | null;
  created_at: string;
  convo?: {
    id: string;
    last_message_at: string | null;
    last_message_preview: string | null;
  } | null;
};

type Option = { id: string; label: string };

export type LeadCreatedKey =
  | "all"
  | "this_month"
  | "last_month"
  | "this_year"
  | "created_asc"
  | "created_desc";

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
  // filters
  const [q, setQ] = React.useState("");
  const [statusVal, setStatusVal] = React.useState("all");
  const [ownerId, setOwnerId] = React.useState("all");
  const [createdKey, setCreatedKey] = React.useState<LeadCreatedKey>("all");

  // email modal
  const [emailLead, setEmailLead] = React.useState<LeadRow | null>(null);

  const statusOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const l of leads) {
      const s = String(l.status ?? "").trim();
      if (s) set.add(s);
    }
    return Array.from(set);
  }, [leads]);

  function onClear() {
    setQ("");
    setStatusVal("all");
    setOwnerId("all");
    setCreatedKey("all");
  }

  const ownerFilterOptions = React.useMemo<Option[]>(() => {
    return [{ id: "unassigned", label: "Unassigned" }, ...ownerOptions];
  }, [ownerOptions]);

  const filtered = React.useMemo(() => {
    const now = new Date();
    const qq = q.trim().toLowerCase();

    let minCreated: Date | null = null;
    let maxCreated: Date | null = null;

    if (createdKey === "this_month") {
      minCreated = startOfThisMonth(now);
    } else if (createdKey === "last_month") {
      minCreated = startOfLastMonth(now);
      maxCreated = startOfThisMonth(now);
    } else if (createdKey === "this_year") {
      minCreated = startOfThisYear(now);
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

      // created range
      if (minCreated || maxCreated) {
        const created = safeDate(l.created_at);
        if (!created) return false;
        if (minCreated && created < minCreated) return false;
        if (maxCreated && created >= maxCreated) return false;
      }

      // search
      if (!qq) return true;

      const hay = [
        l.email,
        l.first_name ?? "",
        l.last_name ?? "",
        l.company_name ?? "",
        l.phone ?? "",
        l.website ?? "",
        l.convo?.last_message_preview ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return hay.includes(qq);
    });

    // sort overrides (created)
    if (createdKey === "created_asc" || createdKey === "created_desc") {
      rows = [...rows].sort((a, b) => {
        const ad = safeDate(a.created_at)?.getTime() ?? 0;
        const bd = safeDate(b.created_at)?.getTime() ?? 0;
        return createdKey === "created_asc" ? ad - bd : bd - ad;
      });
    }

    return rows;
  }, [leads, q, statusVal, ownerId, createdKey]);

  return (
    <>
      <PageIntro
        entity="lead"
        left={
          <LeadsFilters
            statusVal={statusVal}
            onStatusChange={setStatusVal}
            statusOptions={statusOptions}
            ownerId={ownerId}
            onOwnerChange={setOwnerId}
            ownerOptions={ownerFilterOptions}
            createdKey={createdKey}
            onCreatedChange={setCreatedKey}
            onClear={onClear}
          />
        }
        right={<div className="muted">{filtered.length} leads</div>}
        create={{
          icon: <Icon name="plus" />,
          ariaLabel: "New lead",
          panel: ({ close }) => (
            <CreateLeadInline
              onCreate={createLead}
              onCreated={() => close()}
              onClose={close}
            />
          ),
        }}
      />

      <LeadsListClient
        leads={filtered}
        ownerOptions={ownerOptions}
        onEmailLead={(l) => setEmailLead(l)}
      />

      <LeadEmailModal
        open={!!emailLead}
        lead={emailLead}
        onClose={() => setEmailLead(null)}
      />
    </>
  );
}