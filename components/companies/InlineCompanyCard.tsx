"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import Select, { type SelectOption } from "@/components/ui/Select";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { Company } from "@/lib/companies/types";
import type { WebsiteCMS } from "@/lib/companies/types";

export type CompanyContactOption = { id: string; label: string };

type Mode = "edit" | "create";

type Props = {
  company: Company; // in create mode this is your draft object
  primaryContactOptions?: CompanyContactOption[];

  // existing edit behavior
  onPatchCompany?: (companyId: string, patch: Partial<Company>) => void;

  // create-mode draft wiring
  mode?: Mode;
  onDraftChange?: (patch: Partial<Company>) => void;
  onCreate?: () => void;

  /**
   * Back-compat only: keep prop so callers don't break,
   * but we intentionally do NOT render a Cancel button anymore.
   */
  onCancel?: () => void;

  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="company" />;
}

function toDateInputValue(d: unknown): string {
  if (!d) return "";
  if (typeof d === "string") return d.slice(0, 10);
  if (d instanceof Date && !Number.isNaN(d.getTime())) {
    return d.toISOString().slice(0, 10);
  }
  return "";
}

function safeJsonStringify(value: unknown) {
  if (value == null) return "";
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function normOptionalText(v: string): string | null {
  const t = (v ?? "").trim();
  return t ? t : null;
}

export default function InlineCompanyCard({
  company,
  primaryContactOptions = [],

  onPatchCompany,
  mode = "edit",
  onDraftChange,
  onCreate,
  // onCancel intentionally unused now
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onCancel,

  icon,
}: Props) {
  const isCreate = mode === "create";

  function patch(p: Partial<Company>) {
    if (isCreate) {
      onDraftChange?.(p);
      return;
    }

    // edit mode
    if (!onPatchCompany) return;
    onPatchCompany(company.id, p);
  }

  const primaryContactLabel =
    (company.primary_contact_id
      ? primaryContactOptions.find(
          (o) => String(o.id) === String(company.primary_contact_id)
        )?.label ?? ""
      : "") || "";

  const canSelectContact = primaryContactOptions.length > 0;

  const primaryContactSelectOptions: SelectOption[] = React.useMemo(
    () =>
      primaryContactOptions.map((o) => ({
        value: String(o.id),
        label: o.label,
      })),
    [primaryContactOptions]
  );

  const websiteCmsOptions: SelectOption[] = React.useMemo(
    () => [
      { value: "wordpress", label: "WordPress" },
      { value: "wix", label: "Wix" },
      { value: "squarespace", label: "Squarespace" },
      { value: "custom", label: "Custom / Other" },
    ],
    []
  );

  /**
   * Text fields that should NOT save while typing (edit mode):
   * useInlineDraft keeps a local draft and commits on blur/Enter.
   *
   * In create mode we still call the hooks (hooks rules), but commits are no-ops
   * and we render / update via onDraftChange.
   */
  const nameDraft = useInlineDraft<string>({
    value: isCreate ? String(company.name ?? "") : String(company.name ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ name: next });
    },
  });

  const businessPhoneDraft = useInlineDraft<string>({
    value: String(company.business_phone ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ business_phone: normOptionalText(next) } as any);
    },
  });

  const streetAddressDraft = useInlineDraft<string>({
    value: String(company.street_address ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ street_address: normOptionalText(next) } as any);
    },
  });

  const websiteDraft = useInlineDraft<string>({
    value: String(company.website ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ website: normOptionalText(next) } as any);
    },
  });

  const websiteEmailDraft = useInlineDraft<string>({
    value: String(company.website_email ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ website_email: normOptionalText(next) } as any);
    },
  });

  const websitePasswordDraft = useInlineDraft<string>({
    value: String(company.website_password ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ website_password: normOptionalText(next) } as any);
    },
  });

  const ga4PropertyIdDraft = useInlineDraft<string>({
    value: String(company.ga4_property_id ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ ga4_property_id: normOptionalText(next) } as any);
    },
  });

  // --- looker_studio_link (jsonb) editor ---
  const [lookerText, setLookerText] = React.useState<string>(
    safeJsonStringify((company as any).looker_studio_link)
  );
  const [lookerError, setLookerError] = React.useState<string>("");

  React.useEffect(() => {
    setLookerText(safeJsonStringify((company as any).looker_studio_link));
    setLookerError("");
  }, [company.id, (company as any).looker_studio_link]);

  function commitLookerJson() {
    const trimmed = (lookerText ?? "").trim();

    if (!trimmed) {
      setLookerError("");
      patch({ looker_studio_link: null } as any);
      return;
    }

    try {
      const parsed = JSON.parse(trimmed);
      setLookerError("");
      patch({ looker_studio_link: parsed } as any);
    } catch {
      setLookerError("Invalid JSON. Fix it (or clear the field) and click out.");
    }
  }

  const cardIcon = icon ?? defaultIcon();

  function loadScriptOnce(src: string) {
    return new Promise<void>((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) return resolve();

      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  function normEmail(v: any): string {
    return String(v ?? "").trim().toLowerCase();
  }

  function splitEmails(raw: string): string[] {
    return (raw ?? "")
      .split(/[,;\n]/g)
      .map((s) => normEmail(s))
      .filter(Boolean);
  }

  async function getGoogleAccessToken(scope: string) {
    await loadScriptOnce("https://accounts.google.com/gsi/client");

    // @ts-ignore
    const google = window.google;
    const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID;

    if (!CLIENT_ID) throw new Error("Missing NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID");
    if (!google?.accounts?.oauth2) {
      throw new Error("Google Identity Services not available");
    }

    return new Promise<string>((resolve, reject) => {
      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope,
        callback: (resp: any) => {
          if (resp?.access_token) resolve(resp.access_token);
          else reject(new Error("No access_token returned"));
        },
        error_callback: (e: any) =>
          reject(new Error(e?.message ?? JSON.stringify(e))),
      });

      tokenClient.requestAccessToken({ prompt: "consent" });
    });
  }

  // ===== Drive Folder (edit mode only) =====
  const [driveBusy, setDriveBusy] = React.useState(false);
  const [driveErr, setDriveErr] = React.useState<string>("");

  async function createDriveFolder() {
    try {
      setDriveErr("");
      setDriveBusy(true);

      const raw = window.prompt(
        "Client email(s) to share this folder with (comma-separated):",
        ""
      );
      const client_emails = splitEmails(raw ?? "");

      const accessToken = await getGoogleAccessToken(
        "https://www.googleapis.com/auth/drive"
      );

      const res = await fetch("/api/google/drive/company-folder/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          company_id: company.id,
          company_name: company.name,
          client_emails,
          client_role: "writer",
          peak_role: "writer",
        }),
      });

      const json = await res.json();
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error ?? `Request failed (${res.status})`);
      }

      patch({
        drive_folder_id: json.drive_folder_id,
        drive_folder_url: json.drive_folder_url,
        drive_folder_name: company.name,
        drive_folder_created_at: new Date().toISOString(),
      } as any);
    } catch (e: any) {
      setDriveErr(e?.message ?? String(e));
    } finally {
      setDriveBusy(false);
    }
  }

  return (
    <div
      className="card inline-company-card inline-editor"
      data-post={company.id}
      data-mode={mode}
    >
      {/* Optional: you can render your icon somewhere if you want */}
      {/* <div className="card__icon">{cardIcon}</div> */}

      <div className="section-label">
        <span className="section-label__text">Basic Info</span>
        <span className="divider"></span>
      </div>

      <div className="card__row__1">
        <div className="field">
          <div className="label">Company name</div>
          <input
            className="input"
            type="text"
            value={isCreate ? (company.name ?? "") : nameDraft.draft}
            onChange={(e) => {
              if (isCreate) onDraftChange?.({ name: e.target.value });
              else nameDraft.setDraft(e.target.value);
            }}
            onFocus={isCreate ? undefined : nameDraft.bind.onFocus}
            onBlur={isCreate ? undefined : nameDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : nameDraft.bind.onKeyDown}
            autoFocus={isCreate}
          />
        </div>

        <div className="field">
          <div className="label">Primary contact</div>

          {canSelectContact ? (
            <Select
              className="select"
              ariaLabel="Primary contact"
              value={company.primary_contact_id ? String(company.primary_contact_id) : null}
              options={primaryContactSelectOptions}
              placeholder="—"
              allowNull
              onChange={(next) => patch({ primary_contact_id: next } as any)}
              disabled={false}
            />
          ) : (
            <div className="input muted">{primaryContactLabel || "—"}</div>
          )}
        </div>

        <div className="field">
          <div className="label">Business phone</div>
          <input
            className="input"
            type="text"
            value={isCreate ? (company.business_phone ?? "") : businessPhoneDraft.draft}
            placeholder="(555) 555-5555"
            onChange={(e) => {
              if (isCreate) onDraftChange?.({ business_phone: e.target.value } as any);
              else businessPhoneDraft.setDraft(e.target.value);
            }}
            onFocus={isCreate ? undefined : businessPhoneDraft.bind.onFocus}
            onBlur={isCreate ? undefined : businessPhoneDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : businessPhoneDraft.bind.onKeyDown}
          />
        </div>

        <div className="field">
          <div className="label">Street address</div>
          <input
            className="input"
            type="text"
            value={isCreate ? (company.street_address ?? "") : streetAddressDraft.draft}
            placeholder="123 Main St, City, ST"
            onChange={(e) => {
              if (isCreate) onDraftChange?.({ street_address: e.target.value } as any);
              else streetAddressDraft.setDraft(e.target.value);
            }}
            onFocus={isCreate ? undefined : streetAddressDraft.bind.onFocus}
            onBlur={isCreate ? undefined : streetAddressDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : streetAddressDraft.bind.onKeyDown}
          />
        </div>
      </div>

      <div className="section-label">
        <span className="section-label__text">Website</span>
        <span className="divider"></span>
      </div>

      <div className="card__row__1">
        <div className="field">
          <div className="label">Website</div>
          <input
            className="input"
            type="text"
            value={isCreate ? (company.website ?? "") : websiteDraft.draft}
            placeholder="example.com"
            onChange={(e) => {
              if (isCreate) onDraftChange?.({ website: e.target.value } as any);
              else websiteDraft.setDraft(e.target.value);
            }}
            onFocus={isCreate ? undefined : websiteDraft.bind.onFocus}
            onBlur={isCreate ? undefined : websiteDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : websiteDraft.bind.onKeyDown}
          />
        </div>

        <div className="field">
          <div className="label">Website CMS</div>
          <Select
            className="select"
            ariaLabel="Website CMS"
            value={(company.website_cms as any) ? String(company.website_cms as any) : null}
            options={websiteCmsOptions}
            placeholder="—"
            allowNull
            onChange={(next) => patch({ website_cms: (next as WebsiteCMS | null) ?? null })}
          />
        </div>

        <div className="field">
          <div className="label">Website email</div>
          <input
            className="input"
            type="email"
            value={isCreate ? (company.website_email ?? "") : websiteEmailDraft.draft}
            placeholder="admin@example.com"
            onChange={(e) => {
              if (isCreate) onDraftChange?.({ website_email: e.target.value } as any);
              else websiteEmailDraft.setDraft(e.target.value);
            }}
            onFocus={isCreate ? undefined : websiteEmailDraft.bind.onFocus}
            onBlur={isCreate ? undefined : websiteEmailDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : websiteEmailDraft.bind.onKeyDown}
          />
        </div>

        <div className="field">
          <div className="label">Website password</div>
          <input
            className="input"
            type="password"
            value={isCreate ? (company.website_password ?? "") : websitePasswordDraft.draft}
            placeholder="••••••••"
            onChange={(e) => {
              if (isCreate) onDraftChange?.({ website_password: e.target.value } as any);
              else websitePasswordDraft.setDraft(e.target.value);
            }}
            onFocus={isCreate ? undefined : websitePasswordDraft.bind.onFocus}
            onBlur={isCreate ? undefined : websitePasswordDraft.bind.onBlur}
            onKeyDown={isCreate ? undefined : websitePasswordDraft.bind.onKeyDown}
            autoComplete="new-password"
          />
        </div>
      </div>

      <div className="section-label">
        <span className="section-label__text">Analytics</span>
        <span className="divider"></span>
      </div>

      <div className="card__row__1">
        <div className="card__col__1">
          <div className="field" style={{ width: "65%" }}>
            <div className="label">GA4 property ID</div>
            <input
              className="input"
              type="text"
              value={isCreate ? (company.ga4_property_id ?? "") : ga4PropertyIdDraft.draft}
              placeholder="123456789"
              onChange={(e) => {
                if (isCreate) onDraftChange?.({ ga4_property_id: e.target.value } as any);
                else ga4PropertyIdDraft.setDraft(e.target.value);
              }}
              onFocus={isCreate ? undefined : ga4PropertyIdDraft.bind.onFocus}
              onBlur={isCreate ? undefined : ga4PropertyIdDraft.bind.onBlur}
              onKeyDown={isCreate ? undefined : ga4PropertyIdDraft.bind.onKeyDown}
            />
          </div>

          <div className="field" style={{ width: "30%" }}>
            <div className="label">GA4 property start date</div>
            <input
              className="input"
              type="date"
              value={toDateInputValue(company.ga4_property_start_date as any)}
              onChange={(e) =>
                patch({ ga4_property_start_date: e.target.value || null } as any)
              }
            />
          </div>
        </div>

        <div className="field">
          <div className="label">Looker Studio link</div>
          <textarea
            className="input"
            rows={5}
            value={lookerText}
            placeholder='{"url":"https://...","notes":"..."}'
            onChange={(e) => setLookerText(e.target.value)}
            onBlur={commitLookerJson}
          />
          {lookerError ? (
            <div className="muted" style={{ marginTop: 6 }}>
              {lookerError}
            </div>
          ) : null}
        </div>

        {/* DRIVE (edit mode only) */}
        {!isCreate ? (
          <>
            <div className="section-label">
              <span className="section-label__text">Drive</span>
              <span className="divider"></span>
            </div>

            <div className="card__row__1">
              <div className="field" style={{ width: "100%" }}>
                <div className="label">Company folder</div>

                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                  {company.drive_folder_id ? (
                    <>
                      <a
                        className="input"
                        href={
                          (company as any).drive_folder_url ??
                          `https://drive.google.com/drive/folders/${(company as any).drive_folder_id}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        style={{ width: "auto", padding: "10px 12px", textDecoration: "none" }}
                      >
                        Open Drive Folder
                      </a>

                      <div className="muted" style={{ fontSize: 12 }}>
                        {(company as any).drive_folder_id}
                      </div>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="create-btn"
                      onClick={createDriveFolder}
                      disabled={driveBusy || !String(company.name ?? "").trim()}
                    >
                      {driveBusy ? "Creating…" : "Create Drive Folder"}
                    </button>
                  )}
                </div>

                {driveErr ? (
                  <div className="muted" style={{ marginTop: 8 }}>
                    <strong>Drive:</strong> {driveErr}
                  </div>
                ) : null}
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* Create-mode footer (Cancel removed) */}
      {isCreate ? (
        <div className="inline-editor__footer">
          <div className="inline-editor__footer__left">
            <div className="muted">
              {company.name?.trim() ? "" : "Add a company name to create."}
            </div>
          </div>

          <div className="inline-editor__footer__right">
            <button
              type="button"
              className="create-btn"
              onClick={onCreate}
              disabled={!company.name?.trim()}
            >
              Create
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
