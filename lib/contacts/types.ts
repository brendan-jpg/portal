export type Contact = {
  id: string;

  first_name?: string | null;
  last_name?: string | null;

  email?: string | null;
  phone?: string | null;

  linked_user_id?: string | null;

  created_at?: string;
  updated_at?: string;

  href?: string | null;
};

export function contactFullName(c: Contact) {
  return [c.first_name, c.last_name].filter(Boolean).join(" ").trim();
}
