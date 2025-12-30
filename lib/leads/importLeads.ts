// lib/leads/importLeads.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export type ImportMode = "skip_dupes" | "update_blanks" | "overwrite";

export type ImportLeadRow = {
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  phone?: string | null;
  website?: string | null;
  status?: string | null;        // from CSV (string)
  owner_user_id?: string | null; // optional UUID
  notes?: string | null;
  source?: string | null;
};

// If you want strict validation, list your enum values here.
// If you don’t know them right now, leave it empty and we’ll just default to 'new'.
const ALLOWED_STATUSES = new Set<string>([
  "new",
  // add yours: "contacted", "qualified", "won", "lost", etc.
]);

function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function normEmail(v: any): string {
  return String(v ?? "").trim().toLowerCase();
}

function pickText(v: any): string | null {
  const s = String(v ?? "").trim();
  return s ? s : null;
}

function normPhone(v: any): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const cleaned = s.replace(/[^\d+]/g, "");
  return cleaned || null;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

type LeadDBRow = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  website: string | null;
  status: string; // enum in DB
  owner_user_id: string | null;
  notes: string | null;
  source: string | null;
};

export async function importLeadsAction(args: {
  rows: ImportLeadRow[];
  mode?: ImportMode;                 // default: update_blanks
  default_owner_user_id?: string | null;
  default_status?: string | null;    // if provided AND valid, used when CSV blank
  source?: string;                   // default: "csv_import"
}): Promise<{
  import_batch_id: string;
  received: number;
  deduped_in_file: number;
  invalid: number;
  inserted_or_updated: number;
  skipped: number;
  errors: { rowIndex: number; reason: string; email?: string }[];
}> {
  const mode: ImportMode = args.mode ?? "update_blanks";
  const source = (args.source ?? "csv_import").trim() || "csv_import";
  const import_batch_id = crypto.randomUUID();

  const received = args.rows?.length ?? 0;
  const errors: { rowIndex: number; reason: string; email?: string }[] = [];

  // 1) normalize + validate + de-dupe within file
  const seen = new Set<string>();
  let deduped_in_file = 0;
  let invalid = 0;

  const normalized: ImportLeadRow[] = [];

  (args.rows ?? []).forEach((r, idx) => {
    const email = normEmail(r.email);
    if (!email || !email.includes("@")) {
      invalid++;
      errors.push({ rowIndex: idx, reason: "Invalid email", email: r.email });
      return;
    }
    if (seen.has(email)) {
      deduped_in_file++;
      return;
    }
    seen.add(email);

    // status: blank -> null so DB default can apply on inserts
    let status = pickText(r.status);
    if (status) status = status.toLowerCase();

    // If you provided allowed statuses, enforce them:
    if (status && ALLOWED_STATUSES.size && !ALLOWED_STATUSES.has(status)) {
      status = null;
    }

    // default_status: only apply if CSV status is blank AND default is valid
    let defaultStatus = pickText(args.default_status);
    if (defaultStatus) defaultStatus = defaultStatus.toLowerCase();
    if (defaultStatus && ALLOWED_STATUSES.size && !ALLOWED_STATUSES.has(defaultStatus)) {
      defaultStatus = null;
    }
    if (!status && defaultStatus) status = defaultStatus;

    normalized.push({
      email,
      first_name: pickText(r.first_name),
      last_name: pickText(r.last_name),
      company_name: pickText(r.company_name),
      phone: normPhone(r.phone),
      website: pickText(r.website),
      status, // possibly null
      owner_user_id: pickText(r.owner_user_id) ?? pickText(args.default_owner_user_id),
      notes: pickText(r.notes),
    });
  });

  if (!normalized.length) {
    return {
      import_batch_id,
      received,
      deduped_in_file,
      invalid,
      inserted_or_updated: 0,
      skipped: 0,
      errors,
    };
  }

  // 2) fetch existing by email
  const emails = normalized.map((r) => r.email);
  const emailChunks = chunk(emails, 200);
  const existingByEmail = new Map<string, LeadDBRow>();

  const admin = supabaseAdmin();

  for (const c of emailChunks) {
    const { data, error } = await admin
      .from("leads")
      .select("id,email,first_name,last_name,company_name,phone,website,status,owner_user_id,notes")
      .in("email", c);

    if (error) throw new Error(`importLeadsAction: fetch existing failed: ${error.message}`);
    for (const row of data ?? []) existingByEmail.set(row.email, row as LeadDBRow);
  }

  // 3) build upsert rows (IMPORTANT: for inserts, omit status if null to allow DB default)
  const toUpsert: any[] = [];
  let skipped = 0;

  for (const r of normalized) {
    const ex = existingByEmail.get(r.email);

    if (!ex) {
      const insertRow: any = {
        email: r.email,
        first_name: r.first_name ?? null,
        last_name: r.last_name ?? null,
        company_name: r.company_name ?? null,
        phone: r.phone ?? null,
        website: r.website ?? null,
        owner_user_id: r.owner_user_id ?? null,
        notes: r.notes ?? null,
        source,
        import_batch_id,
      };
      // only include status if present; otherwise DB default 'new'
      if (!isBlank(r.status)) insertRow.status = r.status;
      toUpsert.push(insertRow);
      continue;
    }

    if (mode === "skip_dupes") {
      skipped++;
      continue;
    }

    if (mode === "overwrite") {
      const overwriteRow: any = {
        id: ex.id,
        email: r.email,
        first_name: r.first_name ?? null,
        last_name: r.last_name ?? null,
        company_name: r.company_name ?? null,
        phone: r.phone ?? null,
        website: r.website ?? null,
        owner_user_id: r.owner_user_id ?? null,
        notes: r.notes ?? null,
        source,
        import_batch_id,
      };
      // overwrite includes status if provided; if blank, leave it alone by omitting it
      if (!isBlank(r.status)) overwriteRow.status = r.status;
      toUpsert.push(overwriteRow);
      continue;
    }

    // update_blanks: fill only DB blanks
    const patch: any = { id: ex.id, email: r.email, source, import_batch_id };

    if (isBlank(ex.first_name) && !isBlank(r.first_name)) patch.first_name = r.first_name;
    if (isBlank(ex.last_name) && !isBlank(r.last_name)) patch.last_name = r.last_name;
    if (isBlank(ex.company_name) && !isBlank(r.company_name)) patch.company_name = r.company_name;
    if (isBlank(ex.phone) && !isBlank(r.phone)) patch.phone = r.phone;
    if (isBlank(ex.website) && !isBlank(r.website)) patch.website = r.website;
    if (isBlank(ex.owner_user_id) && !isBlank(r.owner_user_id)) patch.owner_user_id = r.owner_user_id;
    if (isBlank(ex.notes) && !isBlank(r.notes)) patch.notes = r.notes;

    // status is NOT "blank fill" typically (because it's not nullable and has default),
    // but if you want that behavior: only set it if DB status is 'new' and import has a non-blank status.
    // Uncomment if you want:
    // if (ex.status === "new" && !isBlank(r.status)) patch.status = r.status;

    toUpsert.push(patch);
  }

  // 4) upsert in chunks
  const upsertChunks = chunk(toUpsert, 200);
  let inserted_or_updated = 0;


  for (const c of upsertChunks) {
    const { data, error } = await admin
      .from("leads")
      .upsert(c, { onConflict: "email" })
      .select("id");

    if (error) throw new Error(`importLeadsAction: upsert failed: ${error.message}`);
    inserted_or_updated += (data ?? []).length;
  }

  return {
    import_batch_id,
    received,
    deduped_in_file,
    invalid,
    inserted_or_updated,
    skipped,
    errors,
  };
}
