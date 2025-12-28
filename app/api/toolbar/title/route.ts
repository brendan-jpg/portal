import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

function isUuid(v: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
}

// Configuration with special handling for user_profiles
const ENTITY_CONFIG: Record<
  string,
  { 
    table: string; 
    field: string; 
    idColumn?: string;  // Optional: specify which column to use for WHERE clause
  }
> = {
  companies: { table: "companies", field: "name" },
  projects: { table: "projects", field: "display_name" },
  tasks: { table: "tasks", field: "name" },
  contacts: { table: "contacts", field: "display_name" },
  leads: { table: "leads", field: "display_name" },
  
  // Special case: user_profiles uses profile_id as the lookup column
  team: { 
    table: "user_profiles", 
    field: "display_name",
    idColumn: "profile_id"  // Query by profile_id instead of id
  },
};

function sectionToEntity(section: string) {
  switch (section) {
    case "companies":
      return "company";
    case "projects":
      return "project";
    case "tasks":
      return "task";
    case "contacts":
      return "contact";
    case "leads":
      return "lead";
    case "team":
      return "team";
    default:
      return "base";
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const section = String(url.searchParams.get("section") ?? "").trim();
  const id = String(url.searchParams.get("id") ?? "").trim();

  console.log(`[ToolbarTitle API] Request: section="${section}" id="${id}"`);

  if (!section || !id || !isUuid(id)) {
    console.warn(`[ToolbarTitle API] Invalid params`);
    return NextResponse.json({ entity: "base", title: "" }, { status: 200 });
  }

  const config = ENTITY_CONFIG[section];
  if (!config) {
    console.warn(`[ToolbarTitle API] Unknown section: "${section}"`);
    return NextResponse.json({ entity: "base", title: "" }, { status: 200 });
  }

  const supabase = await supabaseServer();
  const entity = sectionToEntity(section);

  // Use custom ID column if specified, otherwise default to "id"
  const idColumn = config.idColumn || "id";

  try {
    console.log(
      `[ToolbarTitle API] Querying ${config.table}.${config.field} where ${idColumn}="${id}"`
    );

    const { data, error } = await supabase
      .from(config.table)
      .select(config.field)
      .eq(idColumn, id)  // Use the specified ID column
      .maybeSingle();

    if (error) {
      console.error(`[ToolbarTitle API] DB error:`, error);
      return NextResponse.json({ entity: "base", title: "" }, { status: 200 });
    }

    if (!data) {
      console.warn(`[ToolbarTitle API] No row found for ${section}/${id}`);
      return NextResponse.json({ entity: "base", title: "" }, { status: 200 });
    }

    const fieldValue = (data as Record<string, any>)[config.field];
    const title = String(fieldValue ?? "").trim();

    if (title) {
      console.log(`[ToolbarTitle API] ✅ SUCCESS: title="${title}"`);
      return NextResponse.json({ entity, title }, { status: 200 });
    } else {
      console.warn(`[ToolbarTitle API] ⚠️ Empty title - field exists but value is null/empty`);
      return NextResponse.json({ entity, title: "" }, { status: 200 });
    }
  } catch (err) {
    console.error(`[ToolbarTitle API] Unexpected error:`, err);
    return NextResponse.json({ entity: "base", title: "" }, { status: 200 });
  }
}