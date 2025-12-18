"use client";

import * as React from "react";
import type { Contact } from "@/lib/contacts/types";
import { patchContact, setContactCompanies } from "@/lib/contacts/actions";

import ArchiveIntro from "@/components/archive/ArchiveIntro";
import ContactsList from "@/components/contacts/ContactsList";
import CreateContactInline from "@/components/contacts/CreateContactInline";
import Icon from "@/components/ui/icons";


type Option = { id: string; label: string };

type Props = {
  initialContacts: Contact[];
  companyOptions: Option[];
};

export default function ContactsClient({ initialContacts, companyOptions }: Props) {
  const [contacts, setContacts] = React.useState<Contact[]>(initialContacts);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setContacts(initialContacts);
  }, [initialContacts]);

  function onPatchContact(contactId: string, patch: Partial<Contact>) {
    setContacts((prev) =>
      prev.map((c) => (c.id === contactId ? { ...c, ...patch } : c))
    );

    startTransition(async () => {
      const updated = await patchContact(contactId, patch);
      setContacts((prev) => prev.map((c) => (c.id === contactId ? updated : c)));
    });
  }

  function onSetCompanies(contactId: string, companyIds: string[]) {
    // optimistic update for UI
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId ? { ...c, company_ids: companyIds } : c
      )
    );

    startTransition(async () => {
      const updated = await setContactCompanies(contactId, companyIds);
      setContacts((prev) => prev.map((c) => (c.id === contactId ? updated : c)));
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      <div>
<ArchiveIntro
  entity="contact"
  title="Contacts"
  create={{
    icon: <Icon name="plus" />,
    ariaLabel: "New contact",
    panel: ({ close }) => (
      <CreateContactInline
        companyOptions={companyOptions}
        onCreated={(created) => setContacts((prev) => [created, ...prev])}
        onClose={close}
      />
    ),
  }}
/>

      </div>

      <ContactsList contacts={contacts} onPatchContact={onPatchContact} />
      {/* Note: the archive list cards may not expose companies editing — that’s OK.
          The InlineContactCard (on /contacts/[id]) will use onSetCompanies. */}
    </div>
  );
}
