"use client";

import * as React from "react";
import InlineContactCard from "@/components/contacts/InlineContactCard";
import type { Contact } from "@/lib/contacts/types";
import { patchContact, setContactCompanies } from "@/lib/contacts/actions";

type Option = { id: string; label: string };

type Props = {
  contact: Contact;
  companyOptions: Option[];
};

export default function InlineContactCardClient({
  contact: initialContact,
  companyOptions,
}: Props) {
  const [contact, setContact] = React.useState(initialContact);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setContact(initialContact);
  }, [initialContact]);

  function onPatchContact(contactId: string, patch: Partial<Contact>) {
    setContact((prev) => ({ ...prev, ...patch }));

    startTransition(async () => {
      const updated = await patchContact(contactId, patch);
      setContact(updated);
    });
  }

  function onSetCompanies(contactId: string, companyIds: string[]) {
    // optimistic update for linked companies
    setContact((prev) => ({ ...prev, company_ids: companyIds }));

    startTransition(async () => {
      const updated = await setContactCompanies(contactId, companyIds);
      setContact(updated);
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      <InlineContactCard
        contact={contact}
        companyOptions={companyOptions}
        onPatchContact={onPatchContact}
        onSetCompanies={onSetCompanies}
      />
    </div>
  );
}
