// app/(app)/(client)/ads/page.tsx
import * as React from "react";
import { redirect } from "next/navigation";
import { getViewerContext } from "@/lib/auth/getViewerContext";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function getCompanyIdFromSearchParams(
  searchParams: Record<string, string | string[] | undefined>
) {
  const v = searchParams.companyId;
  return typeof v === "string" ? v : null;
}

export default async function AdsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await getViewerContext();
  if (!viewer) redirect("/login");

  const sp = await searchParams;

  // ✅ CLIENT: derive company from viewer context
  if (viewer.roleSlug === "client") {
    const companyId = viewer.companyIds[0] ?? null;
    if (!companyId) throw new Error("Client user has no linked company.");

    return <AdsClientView companyId={companyId} />;
  }

  // ✅ INTERNAL: allow ?companyId=... temporarily
  const companyId = getCompanyIdFromSearchParams(sp);

  if (!companyId) {
    return (
      <div className="page-grid" data-entity="base">
        <div className="page-main">
          <section className="module-card" data-entity="base">
            <div className="module-card__top">
              <div className="module-card__title">Ads Data</div>
              <div className="module-card__kicker">Internal</div>
            </div>
            <div className="module-card__body">
              <div className="module-metric-row">
                <div className="module-metric-label">Status</div>
                <div className="module-metric-value muted">
                  Missing company context. Add <code>?companyId=...</code>{" "}
                  (temporary), or wire this page to your “active company”
                  selection.
                </div>
              </div>
            </div>
          </section>
        </div>
        <div className="page-side" />
      </div>
    );
  }

  return <AdsClientView companyId={companyId} />;
}

async function AdsClientView({ companyId }: { companyId: string }) {
  const supabase = await supabaseServer();

  const { data } = await supabase
    .from("companies")
    .select("id, name, looker_studio_link")
    .eq("id", companyId)
    .single();

  const name = data?.name ?? "Company";
  const looker = data?.looker_studio_link ?? null;

  return (
    <div className="page-grid" data-entity="base">
      <div className="page-main">
        <section className="module-card" data-entity="base">
          <div className="module-card__top">
            <div className="module-card__title">Ads Data</div>
            <div className="module-card__kicker">{name}</div>
          </div>

          <div className="module-card__body">
            <div className="module-metric-row">
              <div className="module-metric-label">Dashboard</div>
              <div className="module-metric-value">
                {looker ? "Connected" : "Not connected"}
              </div>
            </div>

            {looker ? (
              <div style={{ marginTop: 14 }}>
                <div className="muted" style={{ marginBottom: 8 }}>
                  Embedded Looker Studio
                </div>
                <div style={{ width: "100%", aspectRatio: "16 / 9" }}>
                  <iframe
                    src={looker}
                    style={{
                      width: "100%",
                      height: "100%",
                      border: 0,
                      borderRadius: "var(--radius)",
                    }}
                    allowFullScreen
                  />
                </div>
              </div>
            ) : (
              <div className="muted" style={{ marginTop: 10 }}>
                Add a Looker Studio link to this company to enable the embed.
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="page-side" />
    </div>
  );
}
