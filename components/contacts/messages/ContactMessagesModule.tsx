// components/contacts/messages/ContactMessagesModule.tsx
import ContactsMessagesClient from "./ContactsMessagesClient";
import { getContactMessages } from "@/lib/contacts/messages/actions";
import type { Contact } from "@/lib/contacts/types";

type Props = {
  contactId: string;
  contact: Contact;
};

export default async function ContactMessagesModule({ contactId, contact }: Props) {
  const initialMessages = await getContactMessages({ contact_id: contactId, limit: 50 });

  return (
    <ContactsMessagesClient contact={contact} initialMessages={initialMessages} />
  );
}
