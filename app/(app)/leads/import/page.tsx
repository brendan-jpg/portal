"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { parse } from "papaparse";

import Select, { type SelectOption } from "@/components/ui/Select";
import {
  importLeadsAction,
  type ImportMode,
  type ImportLeadRow,
} from "@/lib/leads/importLeads";

type ParsedRow = Record<string, string>;

function parseCSV(text: string): { rows: ParsedRow[]; headers: string[] } {
  const res = parse<Record<string, any>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => String(h ?? "").trim(),
  });

  // Don't hard-fail on delimiter autodetect warning
  const fatal = (res.errors ?? []).filter((e) => {
    const msg = String(e?.message ?? "").toLowerCase();
    if (msg.includes("unable to auto-detect delimiting character")) return false;
    return true;
  });

  if (fatal.length) throw new Error(fatal[0].message);

  const headers = (res.meta.fields ?? []).filter(Boolean);

  const rows: ParsedRow[] = (res.data ?? []).map((r: any) => {
    const out: ParsedRow = {};
    for (const h of headers) out[h] = String(r?.[h] ?? "");
    return out;
  });

  return { rows, headers };
}

function guessMapping(headers: string[]) {
  const h = headers.map((x) => x.toLowerCase());

  const pick = (cands: string[]) => {
    for (const c of cands) {
      const idx = h.findIndex((x) => x === c || x.includes(c));
      if (idx >= 0) return headers[idx];
    }
    return "";
  };

  return {
    email: pick(["email", "email address"]),
    first_name: pick(["first_name", "firstname", "first name", "fname", "given"]),
    last_name: pick(["last_name", "lastname", "last name", "lname", "surname", "family"]),
    company_name: pick(["company", "company_name", "organization", "business"]),
    phone: pick(["phone", "phone number", "mobile", "tel"]),
    website: pick(["website", "url", "site", "domain"]),
    source: pick(["source", "lead source", "utm_source"]),
    status: pick(["status", "lead status"]),
    owner_user_id: pick(["owner_user_id", "owner", "lead owner"]),
    notes: pick(["notes", "note", "comments", "comment"]),
  };
}

export default function LeadsImportPage() {
  const router = useRouter();
  const [raw, setRaw] = React.useState<ParsedRow[]>([]);
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [mapping, setMapping] = React.useState<Record<string, string>>({});
  const [mode, setMode] = React.useState<ImportMode>("update_blanks");
  const [defaultStatus, setDefaultStatus] = React.useState<string>("new");
  const [defaultSource, setDefaultSource] = React.useState<string>("csv_import");
  const [isLoading, setIsLoading] = React.useState(false);
  const [result, setResult] = React.useState<any>(null);
  const [err, setErr] = React.useState<string | null>(null);

  async function onFile(file: File) {
    setErr(null);
    setResult(null);

    const text = await file.text();
    const { rows, headers } = parseCSV(text);

    setRaw(rows);
    setHeaders(headers);
    setMapping(guessMapping(headers));
  }

  function buildImportRows(): ImportLeadRow[] {
    const m = mapping;

    return raw.map((r) => ({
      email: m.email ? r[m.email] ?? "" : "",
      first_name: m.first_name ? r[m.first_name] ?? "" : "",
      last_name: m.last_name ? r[m.last_name] ?? "" : "",
      company_name: m.company_name ? r[m.company_name] ?? "" : "",
      phone: m.phone ? r[m.phone] ?? "" : "",
      website: m.website ? r[m.website] ?? "" : "",
      source: m.source ? r[m.source] ?? "" : "",
      status: m.status ? r[m.status] ?? "" : "",
      notes: m.notes ? r[m.notes] ?? "" : "",
      owner_user_id: m.owner_user_id ? r[m.owner_user_id] ?? "" : "",
    }));
  }

async function runImport() {
  setErr(null);
  setResult(null);
  setIsLoading(true);

  try {
    const rows = buildImportRows();

    const res = await importLeadsAction({
      rows,
      mode,
      default_status: defaultStatus,
      source: defaultSource,
    });

setResult(res);

setTimeout(() => {
  router.push("/leads");
}, 800);

  } catch (e: any) {
    setErr(e?.message ?? "Import failed");
  } finally {
    setIsLoading(false);
  }
}


  const preview = raw.slice(0, 5);

  const headerOptions: SelectOption[] = headers.map((h) => ({
    value: h,
    label: h,
  }));

  const modeOptions: SelectOption[] = [
    { value: "update_blanks", label: "Update blanks (recommended)" },
    { value: "skip_dupes", label: "Skip duplicates" },
    { value: "overwrite", label: "Overwrite existing fields" },
  ];

  const hasFile = raw.length > 0;

  return (
    <div className="page-grid" data-entity="lead">
      {/* LEFT COLUMN - Main content */}
      <div className="page-main">
        <div className="card-grid">
          <div className="leads-card-header">
            <span className="leads-card-title">Import leads</span>
            <input
            className="import-btn"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFile(f);
              }}
            />
                              <button
                    className="submit-btn"
                    disabled={isLoading || !mapping.email}
                    onClick={runImport}
                  >
                    {isLoading ? "Importing…" : `Import ${raw.length} rows`}
                  </button>
            </div>

            <div className="card-body">
            {!!headers.length && (
              <div className="leads-import-grid">
                <div className="leads-import-controls">
                  <div className="leads-import-mapping">

                    {[
                      ["email", "Email (required)"],
                      ["first_name", "First name"],
                      ["last_name", "Last name"],
                      ["company_name", "Company"],
                      ["phone", "Phone"],
                      ["website", "Website"],
                      ["source", "Lead Source"],
                      ["status", "Lead Status"],
                      ["notes", "Notes"],
                      ["owner_user_id", "Owner user id (optional)"],
                    ].map(([key, label]) => (
                      <div key={key} className="leads-import-map-row">
                        <div className="muted">{label}</div>
                        <Select
                          value={mapping[key] ? mapping[key] : null}
                          placeholder="— Not mapped —"
                          options={headerOptions}
                          onChange={(next) =>
                            setMapping((m) => ({ ...m, [key]: next ?? "" }))
                          }
                          allowNull
                        />
                      </div>
                    ))}
                  </div>

<div className="leads-import-block-grid">
                  <div className="leads-import-block">
                    <div className="muted">Duplicate handling</div>
                    <Select
                      value={mode}
                      options={modeOptions}
                      onChange={(next) =>
                        setMode(
                          ((next ?? "update_blanks") as ImportMode) ?? "update_blanks"
                        )
                      }
                      allowNull={false}
                    />
                  </div>

                  <div className="leads-import-block">
                    <div className="muted">
                      Default status (used when CSV status is empty)
                    </div>
                    <input
                      value={defaultStatus}
                      onChange={(e) => setDefaultStatus(e.target.value)}
                    />
                  </div>

                  <div className="leads-import-block">
                    <div className="muted">
                      Default source (used when CSV source is empty)
                    </div>
                    <input
                      value={defaultSource}
                      onChange={(e) => setDefaultSource(e.target.value)}
                    />
                  </div>
                </div>

                  {err && <div style={{ color: "crimson" }}>{err}</div>}
                </div>

                {!!preview.length && (
                  <div className="leads-import-preview">
                    <div className="muted" style={{ marginBottom: 8 }}>
                      Preview (first {preview.length} rows)
                    </div>

                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                          <tr>
                            {headers.slice(0, 8).map((h) => (
                              <th
                                key={h}
                                style={{
                                  textAlign: "left",
                                  padding: 8,
                                  borderBottom: "1px solid var(--border)",
                                }}
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {preview.map((r, idx) => (
                            <tr key={idx}>
                              {headers.slice(0, 8).map((h) => (
                                <td
                                  key={h}
                                  style={{
                                    padding: 8,
                                    borderBottom: "1px solid var(--border)",
                                  }}
                                >
                                  {String(r[h] ?? "")}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {result && (
              <div className="leads-import-result">
                <div className="muted">Result</div>
                <pre style={{ whiteSpace: "pre-wrap" }}>
                  {JSON.stringify(result, null, 2)}
                </pre>

                {!!result?.import_batch_id && (
                  <div className="muted">
                    Batch ID: <code>{String(result.import_batch_id)}</code>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN - Sidebar */}
      <div className="page-side">
        <div className="card side-card">
          <div className="card-header">
            <span className="card-title">Import tips</span>
          </div>
          <div className="card-body">
            <ul style={{ margin: 0, paddingLeft: 15 }}>
              <li className="muted">Email is required and is the dedupe key.</li>
              <li className="muted">Blank/invalid emails will be rejected.</li>
              <li className="muted">
                Use <b>Update blanks</b> to fill missing fields without overwriting.
              </li>
            </ul>
          </div>
        </div>

        <div className="card side-card">
          <div className="card-header">
            <span className="card-title">Batch info</span>
          </div>
          <div className="card-body">
            {!result?.import_batch_id ? (
              <p className="muted" style={{ margin: 0 }}>
                Run an import to generate an import batch ID.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                <div className="muted">
                  Batch ID: <code>{String(result.import_batch_id)}</code>
                </div>
                <div className="muted">
                  Received: <b>{String(result.received ?? 0)}</b>
                </div>
                <div className="muted">
                  Inserted/Updated: <b>{String(result.inserted_or_updated ?? 0)}</b>
                </div>
                <div className="muted">
                  Invalid: <b>{String(result.invalid ?? 0)}</b>
                </div>
              </div>
            )}

            {!hasFile && (
              <p className="muted" style={{ marginTop: 12 }}>
                Upload a CSV to see mapping + preview.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
