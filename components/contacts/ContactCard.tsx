"use client";

import * as React from "react";
import Link from "next/link";
import type { Contact } from "@/lib/contacts/types";
import { contactFullName } from "@/lib/contacts/types";
import Icon from "@/components/ui/icons";

type Props = {
  contact: Contact;

  // optional
  onPatchContact?: (contactId: string, patch: Partial<Contact>) => void;

  titleHref?: string | null;
  icon?: React.ReactNode;
};


function defaultIcon() {
  return <Icon name="contact" />;
}

function normalizeTel(raw: string) {
  return (raw ?? "").trim().replace(/[^\d+]/g, "");
}

export default function ContactCard({ contact, titleHref, icon }: Props) {
  const href = titleHref ?? contact.href ?? null;
  const name = contactFullName(contact) || "Unnamed contact";

  const telHref = contact.phone ? `tel:${normalizeTel(contact.phone)}` : "";
  const mailHref = contact.email ? `mailto:${contact.email}` : "";

  return (
    <div className="pm-card pm-contact-card pm-inline-editor" data-post={contact.id}>
      <div className="pm-card__row__1">
        <div className="pm-card__col__1">
          <div className="pm-card__title_icon_wrap">
            {href ? (
              <Link className="pm-card__icon" href={href}>
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Contact</span>
                  <span className="pm-card__title_value">{name}</span>
                </div>
              </Link>
            ) : (
              <div className="pm-card__icon">
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Contact</span>
                  <span className="pm-card__title_value">{name}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pm-card__col__2">
          <div className="pm-field">
            <div className="pm-label">Email</div>
            {contact.email ? (
              <a className="pm-input" href={mailHref}>
                {contact.email}
              </a>
            ) : (
              <div className="pm-input" />
            )}
          </div>

          <div className="pm-field">
            <div className="pm-label">Phone</div>
            {contact.phone ? (
              <a className="pm-input" href={telHref}>
                {contact.phone}
              </a>
            ) : (
              <div className="pm-input" />
            )}
          </div>

          <div className="pm-field">
            <div className="pm-label">Linked user</div>
            <div className="pm-input">{contact.linked_user_id ?? ""}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
