"use client";

import * as React from "react";
import type { Contact } from "@/lib/contacts/types";
import { patchContact, setContactCompanies } from "@/lib/contacts/actions";

import ContactsList from "@/components/contacts/ContactsList";
import CreateContactInline from "@/components/contacts/CreateContactInline";
import Icon from "@/components/ui/icons";
import { ToolbarLeftInline } from "@/components/toolbar/left/ToolbarLeftInline";

import ContactFilters, {
  type ContactSortKey,
  type ContactStatusKey,
} from "./ContactFilters";

type Option = { id: string; label: string };

type Props = {
  initialContacts: Contact[];
  companyOptions: Option[];
  ownerOptions: Option[];
};

function contactName(c: Contact) {
  const first = String(c.first_name ?? "").trim();
  const last = String(c.last_name ?? "").trim();
  const full = `${first} ${last}`.trim();
  return full || String(c.email ?? "").trim() || "Unnamed contact";
}

export default function ContactsClient({
  initialContacts,
  companyOptions,
  ownerOptions,
}: Props) {
  const [contacts, setContacts] = React.useState<Contact[]>(initialContacts);
  const [pending, startTransition] = React.useTransition();

  // filters
  const [sortKey, setSortKey] = React.useState<ContactSortKey>("name_asc");
  const [status, setStatus] = React.useState<ContactStatusKey>("all");
  const [companyId, setCompanyId] = React.useState("all");
  const [ownerId, setOwnerId] = React.useState("all");

  // selection
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialContacts[0]?.id ?? null
  );

  // create panel
  const [createPanelOpen, setCreatePanelOpen] = React.useState(false);

  React.useEffect(() => setContacts(initialContacts), [initialContacts]);

  function clearFilters() {
    setSortKey("name_asc");
    setStatus("all");
    setCompanyId("all");
    setOwnerId("all");
  }

  function onContactSelect(c: Contact) {
    setSelectedId(c.id);
  }

  function onPatchContact(contactId: string, patch: Partial<Contact>) {
    setContacts((prev) =>
      prev.map((c) => (c.id === contactId ? { ...c, ...patch } : c))
    );

    startTransition(async () => {
      try {
        const updated = await patchContact(contactId, patch);
        setContacts((prev) =>
          prev.map((c) => (c.id === contactId ? updated : c))
        );
      } catch (e) {
        console.error(e);
      }
    });
  }

  function onSetCompanies(contactId: string, companyIds: string[]) {
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId ? { ...c, company_ids: companyIds } : c
      )
    );

    startTransition(async () => {
      try {
        const updated = await setContactCompanies(contactId, companyIds);
        setContacts((prev) =>
          prev.map((c) => (c.id === contactId ? updated : c))
        );
      } catch (e) {
        console.error(e);
      }
    });
  }

  const filteredContacts = React.useMemo(() => {
    let list = [...(contacts ?? [])];

    // status placeholder (no-op for now)
    if (status !== "all") {
      // keep hook for later
    }

    if (companyId !== "all") {
      list = list.filter((c) =>
        (c.company_ids ?? []).map(String).includes(String(companyId))
      );
    }

    // owner placeholder (no-op for now)
    if (ownerId !== "all") {
      // later: filter by owner_user_id
    }

    list.sort((a, b) => {
      if (sortKey === "newest" || sortKey === "oldest") {
        const ad = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bd = b.created_at ? new Date(b.created_at).getTime() : 0;
        return sortKey === "newest" ? bd - ad : ad - bd;
      }

      const an = contactName(a).toLowerCase();
      const bn = contactName(b).toLowerCase();
      return sortKey === "name_asc"
        ? an.localeCompare(bn)
        : bn.localeCompare(an);
    });

    return list;
  }, [contacts, status, companyId, ownerId, sortKey]);

  // keep selection valid under filters
  React.useEffect(() => {
    setSelectedId((prev) => {
      if (!filteredContacts.length) return null;
      if (!prev) return filteredContacts[0].id;
      const stillThere = filteredContacts.some((c) => c.id === prev);
      return stillThere ? prev : filteredContacts[0].id;
    });
  }, [filteredContacts]);

  const selectedContact = React.useMemo(() => {
    if (!selectedId) return null;
    return filteredContacts.find((c) => c.id === selectedId) ?? null;
  }, [filteredContacts, selectedId]);

  // Memoize the toolbar content (filters + new button)
const toolbarContent = React.useMemo(
  () => (
    <>
      <ContactFilters
        sortKey={sortKey}
        onSortChange={setSortKey}
        status={status}
        onStatusChange={setStatus}
        companyId={companyId}
        onCompanyChange={setCompanyId}
        companyOptions={companyOptions}
        ownerId={ownerId}
        onOwnerChange={setOwnerId}
        ownerOptions={ownerOptions}
        onClear={clearFilters}
      />
<button
  type="button"
  data-entity="contact"
  className="new-toggle-btn"
  onClick={() => setCreatePanelOpen((prev) => !prev)} // ✅ Toggle instead of always true
  aria-label="New contact"
  aria-expanded={createPanelOpen}
>
  <Icon name="plus" />
</button>
    </>
  ),
  [
    sortKey,
    status,
    companyId,
    companyOptions,
    ownerId,
    ownerOptions,
    createPanelOpen, // ✅ Add this to dependencies
  ]
);

  return (
    <>
      {/* Inject filters + new button into the toolbar */}
      <ToolbarLeftInline>{toolbarContent}</ToolbarLeftInline>

      <div
        className={`page-grid${pending ? " is-saving" : ""}`}
        data-entity="contact"
      >
        {/* MAIN */}
        <div className="page-main">

                {/* Create panel modal/overlay */}
      {createPanelOpen && (
        <CreateContactInline
          companyOptions={companyOptions}
          onCreated={(created) => {
            setContacts((prev) => [created, ...prev]);
            setSelectedId(created.id);
            setCreatePanelOpen(false);
          }}
          onClose={() => setCreatePanelOpen(false)}
        />
      )}

          <ContactsList
            contacts={filteredContacts}
            onPatchContact={onPatchContact}
          />
        </div>

        {/* SIDE (data only) */}
        <aside className="page-side" id="contacts-rail">
          <div className="muted">Select a contact to view details.</div>
        </aside>
      </div>
    </>
  );
}