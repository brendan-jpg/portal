import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const resend = new Resend(process.env.RESEND_API_KEY);

/* ======================
   helpers
====================== */

function toInt(v: string | null | undefined) {
  const n = parseInt(String(v ?? "0"), 10);
  return Number.isFinite(n) ? n : 0;
}

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function taskTypeLabel(t: any) {
  return t?.task_types?.name ?? t?.task_type_custom ?? "";
}

function taskDisplayLabel(t: any) {
  return (t?.name ?? "").trim() || "(Untitled task)";
}

// Weekly pay period ending Friday (contractors)
function contractorBounds() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const weekday = now.getDay(); // Sun=0 ... Fri=5
  const daysSinceFriday = (weekday + 2) % 7; // Fri => 0
  const end = new Date(now);
  end.setDate(end.getDate() - daysSinceFriday);
  const start = new Date(end);
  start.setDate(start.getDate() - 6);

  return {
    startStr: start.toISOString().slice(0, 10),
    endStr: end.toISOString().slice(0, 10),
  };
}

/* ======================
   route
====================== */

export async function POST(req: Request) {
  try {
    const { user_auth_id, test_to } = await req.json().catch(() => ({}));

    const NEXT_PUBLIC_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const FROM =
      (process.env.RESEND_FROM_ADDRESS || "").trim() ||
      "Portal <brendan@mail.stratalogik.io>";
    const REPLY_TO = (process.env.RESEND_REPLY_TO_EMAIL || "").trim() || undefined;

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: "Missing RESEND_API_KEY" }, { status: 500 });
    }
    if (!NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { error: "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" },
        { status: 500 }
      );
    }

    // Default: contractor auth (seeded user)
    const authId: string =
      user_auth_id ?? "ba1cef4b-04db-47c5-a71d-a9a82ba3f53c";

    const supabaseAdmin = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Recipient email (auth.users)
    const { data: userRes, error: userErr } =
      await supabaseAdmin.auth.admin.getUserById(authId);

    if (userErr) return NextResponse.json({ error: userErr.message }, { status: 400 });

    const authEmail = userRes.user?.email;
    if (!authEmail) {
      return NextResponse.json({ error: "Auth user has no email" }, { status: 400 });
    }

    // Use your own email during testing if you want
    const toEmail =
      typeof test_to === "string" && test_to.includes("@") ? test_to : authEmail;

    // Pay period
    const { startStr, endStr } = contractorBounds();

    // Pull hourly rate from user_profiles.wage
    const { data: profile, error: profErr } = await supabaseAdmin
      .from("user_profiles")
      .select("wage, display_name")
      .eq("auth_user_id", authId)
      .maybeSingle();

    if (profErr) return NextResponse.json({ error: profErr.message }, { status: 400 });

    const hourlyRate = Number(profile?.wage ?? 0);
    if (!Number.isFinite(hourlyRate) || hourlyRate <= 0) {
      return NextResponse.json(
        { error: `Missing/invalid wage for auth_user_id=${authId}` },
        { status: 400 }
      );
    }

    // Pull completed tasks in the period with the fields your UI expects
    const { data: tasks, error: tasksErr } = await supabaseAdmin
      .from("tasks")
      .select(
        `
        id,
        name,
        quantity,
        date_completed,
        time_hour,
        time_minute,
        task_type_custom,
        task_types:task_type_id ( name ),
        projects:project_id ( display_name )
      `
      )
      .eq("completed", true)
      .eq("completed_by_user_id", authId)
      .gte("date_completed", startStr)
      .lte("date_completed", endStr)
      .order("date_completed", { ascending: false });

    if (tasksErr) return NextResponse.json({ error: tasksErr.message }, { status: 400 });

    const totalMins = (tasks ?? []).reduce((sum: number, t: any) => {
      return sum + toInt(t.time_hour) * 60 + toInt(t.time_minute);
    }, 0);

    const totalPay = (totalMins / 60) * hourlyRate;

    const rows = (tasks ?? [])
      .slice(0, 80)
      .map((t: any) => {
        const mins = toInt(t.time_hour) * 60 + toInt(t.time_minute);
        const hm = `${Math.floor(mins / 60)}h ${mins % 60}m`;
        const qty = t.quantity == null ? "" : String(t.quantity);
        const type = taskTypeLabel(t);

        return `<tr>
          <td style="padding:6px;border-bottom:1px solid #eee">${qty}</td>
          <td style="padding:6px;border-bottom:1px solid #eee">${taskDisplayLabel(
            t
          )}</td>
          <td style="padding:6px;border-bottom:1px solid #eee">${type}</td>
          <td style="padding:6px;border-bottom:1px solid #eee">${
            t.projects?.display_name ?? "--"
          }</td>
          <td style="padding:6px;border-bottom:1px solid #eee">${
            t.date_completed ?? ""
          }</td>
          <td style="padding:6px;border-bottom:1px solid #eee">${hm}</td>
        </tr>`;
      })
      .join("");

    const displayName = (profile?.display_name || authEmail).toString();

    const html = `
      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial;line-height:1.45">
        <h2 style="margin:0 0 6px">Paystub (TEST) — Contractor</h2>
        <div style="opacity:.85;margin-bottom:6px">${displayName}</div>
        <div style="opacity:.85;margin-bottom:14px">Period: <b>${startStr}</b> – <b>${endStr}</b></div>

        <div style="display:flex;gap:18px;flex-wrap:wrap;margin:10px 0 16px">
          <div>
            <div style="opacity:.7">Total time</div>
            <div><b>${Math.floor(totalMins / 60)}h ${totalMins % 60}m</b></div>
          </div>
          <div>
            <div style="opacity:.7">Rate</div>
            <div><b>${fmtMoney(hourlyRate)}/hr</b></div>
          </div>
          <div>
            <div style="opacity:.7">Total pay</div>
            <div><b>${fmtMoney(totalPay)}</b></div>
          </div>
        </div>

        <hr style="border:none;border-top:1px solid #ddd;margin:14px 0" />

        <h3 style="margin:0 0 8px">Completed tasks</h3>
        <table style="border-collapse:collapse;width:100%;font-size:14px">
          <thead>
            <tr style="text-align:left;border-bottom:1px solid #ddd">
              <th style="padding:6px">Qty</th>
              <th style="padding:6px">Task</th>
              <th style="padding:6px">Type</th>
              <th style="padding:6px">Project</th>
              <th style="padding:6px">Completed</th>
              <th style="padding:6px">Time</th>
            </tr>
          </thead>
          <tbody>${
            rows ||
            `<tr><td colspan="6" style="padding:6px">No tasks completed in this period.</td></tr>`
          }</tbody>
        </table>

        <p style="opacity:.6;margin-top:12px">Sent by Peak Portal (test).</p>
      </div>
    `;

    const { data: sent, error: sendErr } = await resend.emails.send({
      from: FROM,
      to: toEmail,
      subject: `Paystub (TEST) — ${startStr} to ${endStr}`,
      html,
      ...(REPLY_TO ? { replyTo: REPLY_TO } : {}),
    });

    if (sendErr) return NextResponse.json({ error: sendErr }, { status: 400 });

    return NextResponse.json({
      ok: true,
      to: toEmail,
      authId,
      period: { startStr, endStr },
      hourlyRate,
      taskCount: tasks?.length ?? 0,
      totalPay,
      sent,
    });
  } catch (e: any) {
    console.error("send-paystub error:", e);
    return NextResponse.json(
      { error: e?.message ?? String(e) },
      { status: 500 }
    );
  }
}
