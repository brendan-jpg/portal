"use client";

import * as React from "react";
import type { Contact } from "@/lib/contacts/types";
import ContactCard from "@/components/contacts/ContactCard";

type Props = {
  contacts: Contact[];
  onPatchContact?: (contactId: string, patch: Partial<Contact>) => void;
};

export default function ContactsList({ contacts, onPatchContact }: Props) {
  if (!contacts.length) return <div className="muted">No contacts yet.</div>;

  return (
    <div className="card-grid">
      {contacts.map((c) => (
          <ContactCard
          key={c.id}
            contact={c}
            onPatchContact={onPatchContact}
            titleHref={`/contacts/${c.id}`}
          />
      ))}
    </div>
  );
}
