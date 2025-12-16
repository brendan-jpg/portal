"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import type { Contact } from "@/lib/contacts/types";

type Props = {
  contact: Contact;
  onPatchContact: (contactId: string, patch: Partial<Contact>) => void;
  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="contact" />;
}

export default function InlineContactCard({ contact, onPatchContact }: Props) {
  function patch(p: Partial<Contact>) {
    onPatchContact(contact.id, p);
  }

  return (
    <div className="pm-card pm-inline-contact-card pm-inline-editor" data-post={contact.id}>
      <div className="pm-section-label">
        <span className="pm-section-label__text">Basic Info</span>
        <span className="pm-divider" />
      </div>

      <div className="pm-card__row__1">
        <div className="pm-field">
          <div className="pm-label">First name</div>
          <input
            className="pm-input"
            type="text"
            value={contact.first_name ?? ""}
            onChange={(e) => patch({ first_name: e.target.value || null })}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Last name</div>
          <input
            className="pm-input"
            type="text"
            value={contact.last_name ?? ""}
            onChange={(e) => patch({ last_name: e.target.value || null })}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Email</div>
          <input
            className="pm-input"
            type="email"
            value={contact.email ?? ""}
            onChange={(e) => patch({ email: e.target.value || null })}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Phone</div>
          <input
            className="pm-input"
            type="text"
            value={contact.phone ?? ""}
            onChange={(e) => patch({ phone: e.target.value || null })}
          />
        </div>
      </div>
    </div>
  );
}
