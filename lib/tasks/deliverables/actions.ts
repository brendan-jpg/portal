// lib/tasks/deliverables/actions.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";

function clean(v: string | null | undefined) {
  const s = (v ?? "").trim();
  return s.length ? s : null;
}

/**
 * Extract http(s) URLs from freeform text.
 * - Preserves first-seen order
 * - Dedupe
 * - Strips common trailing punctuation from markdown/parentheses
 */
function extractUrls(raw: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();

  const re = /(https?:\/\/[^\s"'<>]+)/g;
  const matches = raw.match(re) ?? [];

  for (let u of matches) {
    u = u.trim().replace(/[\]\)\}\>\.,;:!]+$/g, "");
    if (!u) continue;
    if (seen.has(u)) continue;
    seen.add(u);
    out.push(u);
  }

  return out;
}

async function getTaskLinks(taskId: string): Promise<{ links: string[]; raw: string | null }> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("tasks")
    .select("work_completed_links, work_completed_raw")
    .eq("id", taskId)
    .single();

  if (error) throw new Error(error.message);

  return {
    links: (data?.work_completed_links as string[] | null) ?? [],
    raw: (data?.work_completed_raw as string | null) ?? null,
  };
}

/**
 * Append a single link to tasks.work_completed_links (deduped).
 * Also appends to work_completed_raw (best-effort) to keep a human-readable trail.
 */
export async function addWorkCompletedLink(input: { taskId: string; url: string }) {
  const taskId = input.taskId;
  const url = clean(input.url);

  if (!url) throw new Error("URL is required.");

  const supabase = await supabaseServer();

  const { links, raw } = await getTaskLinks(taskId);

  const nextLinks = Array.from(new Set([...links, url]));

  const nextRaw = (() => {
    // Keep raw mostly as a textarea-friendly list
    const current = (raw ?? "").trim();
    if (!current) return url;
    // Avoid duplicating in raw if already present
    return current.includes(url) ? current : `${current}\n${url}`;
  })();

  const { data, error } = await supabase
    .from("tasks")
    .update({
      work_completed_links: nextLinks,
      work_completed_raw: nextRaw,
    })
    .eq("id", taskId)
    .select("id, work_completed_links, work_completed_raw, updated_at")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Replace tasks.work_completed_links from a big paste.
 * - parses URLs from rawText
 * - stores rawText as work_completed_raw (exact)
 * - stores extracted URLs as work_completed_links (deduped, ordered)
 */
export async function setWorkCompletedLinksFromPaste(input: { taskId: string; rawText: string }) {
  const taskId = input.taskId;
  const rawText = input.rawText ?? "";

  const supabase = await supabaseServer();

  const links = extractUrls(rawText);

  const { data, error } = await supabase
    .from("tasks")
    .update({
      work_completed_raw: rawText,
      work_completed_links: links,
    })
    .eq("id", taskId)
    .select("id, work_completed_links, work_completed_raw, updated_at")
    .single();

  if (error) throw new Error(error.message);

  return {
    ...data,
    extracted_count: links.length,
  };
}

/**
 * Remove a single link from tasks.work_completed_links.
 * (Does not attempt to surgically edit raw; keeps raw as the historical paste.)
 */
export async function removeWorkCompletedLink(input: { taskId: string; url: string }) {
  const taskId = input.taskId;
  const url = clean(input.url);

  if (!url) throw new Error("URL is required.");

  const supabase = await supabaseServer();

  const { links, raw } = await getTaskLinks(taskId);

  const nextLinks = links.filter((u) => u !== url);

  const { data, error } = await supabase
    .from("tasks")
    .update({
      work_completed_links: nextLinks,
      // keep raw unchanged on purpose (it was a paste)
      work_completed_raw: raw,
    })
    .eq("id", taskId)
    .select("id, work_completed_links, work_completed_raw, updated_at")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * List links (string[])
 */
export async function listWorkCompletedLinks(taskId: string) {
  const { links } = await getTaskLinks(taskId);
  return links;
}
