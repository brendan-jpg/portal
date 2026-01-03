// components/dashboard/client/ClientCompaniesModule.tsx
import * as React from "react";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";

type CompanyLite = {
  id: string;
  name: string | null;
  website: string | null;
  business_phone: string | null;
  street_address: string | null;
  looker_studio_link: string | null;
};

function clean(v: string | null | undefined) {
  const s = (v ?? "").trim();
  return s.length ? s : null;
}

function hostFromUrl(url: string | null) {
  const u = clean(url);
  if (!u) return null;
  try {
    const withProto = u.startsWith("http") ? u : `https://${u}`;
    return new URL(withProto).host.replace(/^www\./, "");
  } catch {
    return u;
  }
}

export default async function ClientCompaniesModule({
  companyIds,
}: {
  companyIds: string[];
}) {
  if (!companyIds.length) {
    return (
      <section className="module-card" data-entity="company">
        <div className="module-card__top">
          <div className="module-card__title">Company</div>
          <div className="module-card__kicker">Client</div>
        </div>

        <div className="module-card__body">
          <div className="module-metric-row">
            <div className="module-metric-label">Status</div>
            <div className="module-metric-value muted">No company linked</div>
          </div>
        </div>

        <div className="module-card__footer">
          <Link className="module-card__link" href="/profile">
            View profile
          </Link>
        </div>
      </section>
    );
  }

  const supabase = await supabaseServer();

  const { data } = await supabase
    .from("companies")
    .select("id, name, website, business_phone, street_address, looker_studio_link")
    .in("id", companyIds)
    .order("name", { ascending: true });

  const companies = (data ?? []) as CompanyLite[];

  const first = companies[0] ?? null;
  const companyCount = companies.length;

  const name = clean(first?.name) ?? "Unnamed company";
  const site = hostFromUrl(first?.website ?? null);
  const phone = clean(first?.business_phone);
  const addr = clean(first?.street_address);
  const hasLooker = !!clean(first?.looker_studio_link);

  return (
    <section className="module-card" data-entity="company">
      <div className="module-card__top">
        <div className="module-card__title">
          {companyCount > 1 ? "Companies" : "Company"}
        </div>
        <div className="module-card__kicker">Client</div>
      </div>

      <div className="module-card__body">
        <div className="module-metric-row">
          <div className="module-metric-label">Name</div>
          <div className="module-metric-value">{name}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Website</div>
          <div className="module-metric-value">{site ?? "—"}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Phone</div>
          <div className="module-metric-value">{phone ?? "—"}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Address</div>
          <div className="module-metric-value">{addr ?? "—"}</div>
        </div>

        <div className="module-metric-row">
          <div className="module-metric-label">Ads dashboard</div>
          <div className="module-metric-value">{hasLooker ? "Connected" : "—"}</div>
        </div>

        {companyCount > 1 ? (
          <div className="module-metric-row">
            <div className="module-metric-label">Linked companies</div>
            <div className="module-metric-value">{companyCount}</div>
          </div>
        ) : null}
      </div>

      <div className="module-card__footer">
        <div className="module-card__footer-row">
          <Link className="module-card__link" href="/profile">
            Company details
          </Link>
          {hasLooker ? (
            <Link className="module-card__link" href="/ads">
              Ads data
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
