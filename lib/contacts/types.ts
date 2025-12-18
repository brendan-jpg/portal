export type Contact = {
  id: string;

  first_name?: string | null;
  last_name?: string | null;

  email?: string | null;
  phone?: string | null;

  linked_user_id?: string | null;

  created_at?: string;
  updated_at?: string;

  // UI-only
  href?: string | null;

  // ✅ UI-only join table convenience
  company_ids?: string[]; // linked companies (contact_companies)
};

export function contactFullName(c: Contact) {
  const name = [c.first_name, c.last_name].filter(Boolean).join(" ").trim();
  return name || c.email || c.id;
}
