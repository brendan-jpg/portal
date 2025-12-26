"use client";

import * as React from "react";
import Link from "next/link";
import type { Contact } from "@/lib/contacts/types";
import { contactFullName } from "@/lib/contacts/types";
import Icon from "@/components/ui/icons";

type Props = {
  contact: Contact;

  // optional inline editing
  onPatchContact?: (contactId: string, patch: Partial<Contact>) => void;

  /**
   * If null/undefined:
   * - read-only cards link to /contacts/[id]
   * - inline cards don't have to link (pass titleHref={null})
   */
  titleHref?: string | null;

  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="contact" />;
}

function normalizeTel(raw: string) {
  return (raw ?? "").trim().replace(/[^\d+]/g, "");
}

export default function ContactCard({
  contact,
  onPatchContact,
  titleHref,
  icon,
}: Props) {
  const canEdit = Boolean(onPatchContact);

  // Default behavior:
  // - If read-only: link to /contacts/[id]
  // - If inline: no link unless you explicitly pass one
  const href =
    titleHref === undefined
      ? canEdit
        ? null
        : `/contacts/${contact.id}`
      : titleHref ?? contact.href ?? null;

  function patch(p: Partial<Contact>) {
    onPatchContact?.(contact.id, p);
  }

  const name = contactFullName(contact) || "Unnamed contact";

  const telHref = contact.phone ? `tel:${normalizeTel(contact.phone)}` : "";
  const mailHref = contact.email ? `mailto:${contact.email}` : "";

return (
  <div
    className="card contact-card"
    data-post={contact.id}
  >
    <div className="card__row__1">
      <div className="card__col__1">
        <div className="card__title_icon_wrap">
          <Link
            className="card__icon"
            href={`/contacts/${contact.id}`}
          >
            {icon ?? defaultIcon()}
            <div className="card__title">
              <span className="card__title_kicker">Contact</span>
              <span className="card__title_value">{name}</span>
            </div>
          </Link>
        </div>
      </div>


        <div className="card__col__2">
          {/* Email */}
          <div className="field">
            <div className="label">Email</div>

            {contact.email ? (
              <a className="input" href={mailHref}>
                {contact.email}
              </a>
            ) : canEdit ? (
              <input
                className="input"
                type="email"
                value={contact.email ?? ""}
                onChange={(e) => patch({ email: e.target.value })}
              />
            ) : (
              <div className="input" />
            )}
          </div>

          {/* Phone */}
          <div className="field">
            <div className="label">Phone</div>

            {contact.phone ? (
              <a className="input" href={telHref}>
                {contact.phone}
              </a>
            ) : canEdit ? (
              <input
                className="input"
                type="text"
                value={contact.phone ?? ""}
                onChange={(e) => patch({ phone: e.target.value })}
              />
            ) : (
              <div className="input" />
            )}
          </div>

          {/* Linked user */}
          <div className="field">
            <div className="label">Linked user</div>

            {!canEdit ? (
              <div className="input">{contact.linked_user_id ?? ""}</div>
            ) : (
              <input
                className="input"
                type="text"
                value={contact.linked_user_id ?? ""}
                onChange={(e) =>
                  patch({ linked_user_id: e.target.value || null })
                }
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
