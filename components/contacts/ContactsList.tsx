"use client";

import * as React from "react";
import type { Contact } from "@/lib/contacts/types";
import ContactCard from "@/components/contacts/ContactCard";

type Props = {
  contacts: Contact[];
  onContactSelect?: (contact: Contact) => void;
  onPatchContact?: (contactId: string, patch: Partial<Contact>) => void;
  selectedContactId?: string | null;
};

export default function ContactsList({
  contacts,
  onContactSelect,
  onPatchContact,
  selectedContactId,
}: Props) {
  if (!contacts.length) return <div className="pm-muted">No contacts yet.</div>;

  const selectionMode = Boolean(onContactSelect);

  return (
    <div className="pm-card-grid">
      {contacts.map((c) => {
        const isSelected = selectedContactId === c.id;

        // Archive mode: link to details page
        // Selection mode: no link (wrapper handles click)
        const titleHref = selectionMode ? null : `/contacts/${c.id}`;

        return (
          <div
            key={c.id}
            className={isSelected ? "pm-card-wrap is-selected" : "pm-card-wrap"}
            tabIndex={selectionMode ? 0 : undefined}
            role={selectionMode ? "button" : undefined}
            onClick={selectionMode ? () => onContactSelect?.(c) : undefined}
            onKeyDown={
              selectionMode
                ? (e) => {
                    if (e.key === "Enter") onContactSelect?.(c);
                    if (e.key === " ") {
                      e.preventDefault();
                      onContactSelect?.(c);
                    }
                  }
                : undefined
            }
          >
            <ContactCard
              contact={c}
              onPatchContact={onPatchContact}
              titleHref={titleHref}
            />
          </div>
        );
      })}
    </div>
  );
}
