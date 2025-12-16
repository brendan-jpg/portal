"use client";

import * as React from "react";
import type { Contact } from "@/lib/contacts/types";
import ContactCard from "@/components/contacts/ContactCard";

type Props = {
  contacts: Contact[];
  onContactSelect?: (contact: Contact) => void;

  // optional: inline editing later
  onPatchContact?: (contactId: string, patch: Partial<Contact>) => void;

  // optional: selected state styling
  selectedContactId?: string | null;
};

export default function ContactsList({
  contacts,
  onContactSelect,
  onPatchContact,
  selectedContactId,
}: Props) {
  if (!contacts.length) return <div className="pm-muted">No contacts yet.</div>;

  return (
    <div className="pm-card-grid">
      {contacts.map((c) => {
        const isSelected = selectedContactId === c.id;

        return (
          <div
            key={c.id}
            className={isSelected ? "pm-card-wrap is-selected" : "pm-card-wrap"}
            tabIndex={onContactSelect ? 0 : undefined}
            role={onContactSelect ? "button" : undefined}
            onClick={onContactSelect ? () => onContactSelect(c) : undefined}
            onKeyDown={
              onContactSelect
                ? (e) => {
                    if (e.key === "Enter") onContactSelect(c);
                    if (e.key === " ") {
                      e.preventDefault();
                      onContactSelect(c);
                    }
                  }
                : undefined
            }
          >
            <ContactCard
              contact={c}
              onPatchContact={onPatchContact}
              titleHref={null}
            />
          </div>
        );
      })}
    </div>
  );
}
