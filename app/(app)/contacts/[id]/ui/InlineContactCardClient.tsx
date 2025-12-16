"use client";

import * as React from "react";
import InlineContactCard from "@/components/contacts/InlineContactCard";
import type { Contact } from "@/lib/contacts/types";
import { patchContact } from "@/lib/contacts/actions";

type Props = {
  contact: Contact;
};

export default function InlineContactCardClient({ contact: initialContact }: Props) {
  const [contact, setContact] = React.useState(initialContact);
  const [isPending, startTransition] = React.useTransition();

  function onPatchContact(contactId: string, patch: Partial<Contact>) {
    setContact((prev) => ({ ...prev, ...patch }));

    startTransition(async () => {
      const updated = await patchContact(contactId, patch);
      setContact(updated);
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      <InlineContactCard contact={contact} onPatchContact={onPatchContact} />
    </div>
  );
}
