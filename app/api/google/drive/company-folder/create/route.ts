import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // server-only
);

type Body = {
  company_id: string;
  company_name: string;

  // clients to share with
  client_emails?: string[];

  // optional extra Peak emails to ensure access (besides whoever created it)
  peak_emails?: string[];

  // optional override of role, default writer
  client_role?: "reader" | "commenter" | "writer";
  peak_role?: "reader" | "commenter" | "writer";
};

function normEmail(v: any): string {
  return String(v ?? "").trim().toLowerCase();
}

function uniqEmails(list: any[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const v of list ?? []) {
    const e = normEmail(v);
    if (!e) continue;
    if (seen.has(e)) continue;
    seen.add(e);
    out.push(e);
  }
  return out;
}

function toDriveRole(role: "reader" | "commenter" | "writer") {
  return role;
}

async function driveFetch(accessToken: string, url: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Drive API error ${res.status} ${res.statusText}: ${text || "(no body)"}`
    );
  }

  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  return res.text();
}

export async function POST(req: Request) {
  try {
    // 1) Require Peak user's access token
    const auth = req.headers.get("authorization") || "";
    const m = auth.match(/^Bearer\s+(.+)$/i);
    const accessToken = m?.[1]?.trim();

    if (!accessToken) {
      return NextResponse.json(
        { ok: false, error: "Missing Authorization: Bearer <access_token>" },
        { status: 401 }
      );
    }

    // 2) Validate env for parent folder
    const PARENT_FOLDER_ID = process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID?.trim();
    if (!PARENT_FOLDER_ID) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Missing env GOOGLE_DRIVE_PARENT_FOLDER_ID (the Peak Clients parent folder ID)",
        },
        { status: 500 }
      );
    }

    const body = (await req.json()) as Body;

    const company_id = String(body.company_id ?? "").trim();
    const company_name = String(body.company_name ?? "").trim();

    if (!company_id || !company_name) {
      return NextResponse.json(
        { ok: false, error: "company_id and company_name are required" },
        { status: 400 }
      );
    }

    // 2.5) Idempotency: if folder already exists for this company, return it
    const { data: existing, error: existingErr } = await supabase
      .from("companies")
      .select("drive_folder_id, drive_folder_url, drive_folder_name")
      .eq("id", company_id)
      .maybeSingle();

    if (existingErr) {
      return NextResponse.json(
        { ok: false, error: `Company lookup failed: ${existingErr.message}` },
        { status: 500 }
      );
    }

    if (existing?.drive_folder_id) {
      return NextResponse.json({
        ok: true,
        company_id,
        drive_folder_id: existing.drive_folder_id,
        drive_folder_url:
          existing.drive_folder_url ??
          `https://drive.google.com/drive/folders/${existing.drive_folder_id}`,
        already_exists: true,
      });
    }

    const client_role = body.client_role ?? "writer";
    const peak_role = body.peak_role ?? "writer";

    const client_emails = uniqEmails(body.client_emails ?? []);
    const peak_emails = uniqEmails(body.peak_emails ?? []);

    // 3) Create folder in Drive (under parent folder)
    const folderName = company_name;
    const createUrl =
      "https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&fields=id,name,webViewLink";

    const created = await driveFetch(accessToken, createUrl, {
      method: "POST",
      body: JSON.stringify({
        name: folderName,
        mimeType: "application/vnd.google-apps.folder",
        parents: [PARENT_FOLDER_ID],
      }),
    });

    const drive_folder_id = created?.id as string | undefined;
    const drive_folder_url =
      (created?.webViewLink as string | undefined) ||
      (drive_folder_id
        ? `https://drive.google.com/drive/folders/${drive_folder_id}`
        : undefined);

    if (!drive_folder_id) {
      return NextResponse.json(
        { ok: false, error: "Drive folder creation did not return an id" },
        { status: 500 }
      );
    }

    // Lock types for TS (avoid closure warnings)
    const folderId: string = drive_folder_id;
    const token: string = accessToken;

    // 4) Share folder with emails
    const sendNotificationEmail =
      (process.env.GOOGLE_DRIVE_SEND_NOTIFICATION_EMAILS ?? "false") === "true";

    async function addPermission(
      token: string,
      folderId: string,
      email: string,
      role: "reader" | "commenter" | "writer"
    ) {
      const permUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        folderId
      )}/permissions?supportsAllDrives=true&sendNotificationEmail=${
        sendNotificationEmail ? "true" : "false"
      }&fields=id`;

      return driveFetch(token, permUrl, {
        method: "POST",
        body: JSON.stringify({
          type: "user",
          role: toDriveRole(role),
          emailAddress: email,
        }),
      });
    }

    for (const e of peak_emails) await addPermission(token, folderId, e, peak_role);
    for (const e of client_emails)
      await addPermission(token, folderId, e, client_role);

    // 5) Persist to Supabase
    const nowIso = new Date().toISOString();

    const { error: companyUpdateError } = await supabase
      .from("companies")
      .update({
        drive_folder_id: folderId,
        drive_folder_url: drive_folder_url ?? null,
        drive_folder_name: folderName,
        drive_folder_created_at: nowIso,
      })
      .eq("id", company_id);

    if (companyUpdateError) {
      return NextResponse.json(
        {
          ok: false,
          error: `Company update failed: ${companyUpdateError.message}`,
        },
        { status: 500 }
      );
    }

    const { error: folderUpsertError } = await supabase
      .from("company_drive_folders")
      .upsert(
        {
          company_id,
          drive_folder_id: folderId,
          drive_folder_url: drive_folder_url ?? null,
          drive_folder_name: folderName,
        },
        { onConflict: "company_id" }
      );

    if (folderUpsertError) {
      return NextResponse.json(
        { ok: false, error: `Folder upsert failed: ${folderUpsertError.message}` },
        { status: 500 }
      );
    }

    // Members (Option A: requires email_norm column + unique constraint on (company_id, email_norm))
    const memberRows = [
      ...peak_emails.map((email) => ({
        company_id,
        email,
        email_norm: email, // already lowercased
        role: peak_role,
        member_type: "peak",
      })),
      ...client_emails.map((email) => ({
        company_id,
        email,
        email_norm: email, // already lowercased
        role: client_role,
        member_type: "client",
      })),
    ];

    if (memberRows.length) {
      const { error: membersError } = await supabase
        .from("company_drive_folder_members")
        .upsert(memberRows, { onConflict: "company_id,email_norm" });

      if (membersError) {
        return NextResponse.json(
          {
            ok: false,
            error: `Folder created, but member DB upsert failed: ${membersError.message}`,
            drive_folder_id: folderId,
            drive_folder_url,
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      company_id,
      drive_folder_id: folderId,
      drive_folder_url,
      shared_with: {
        peak: peak_emails,
        clients: client_emails,
      },
    });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json(
      { ok: false, error: e?.message ?? String(e) },
      { status: 500 }
    );
  }
}
