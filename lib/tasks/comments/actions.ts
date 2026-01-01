"use server";

import { supabaseServer } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { extractMentionHandles } from "./mentions";

export type MentionUser = {
  id: string; // auth_user_id
  handle: string;
  display_name: string | null;
};

export type TaskComment = {
  id: string;
  task_id: string;
  author_user_id: string; // auth.users.id
  body: string;
  mentions: string[];
  created_at: string;
  author?: { display_name: string | null; handle: string | null } | null;
};

export async function listMentionUsers(): Promise<MentionUser[]> {
  const supabase = await supabaseServer();

  const { data, error } = await supabase
    .from("user_profiles")
    .select("auth_user_id, handle, display_name")
    .not("auth_user_id", "is", null)
    .not("handle", "is", null)
    .order("display_name", { ascending: true })
    .limit(500);

  if (error) throw new Error(error.message);

  return (data ?? []).map((r: any) => ({
    id: r.auth_user_id as string,
    handle: r.handle as string,
    display_name: r.display_name ?? null,
  }));
}

export async function listTaskComments(taskId: string): Promise<TaskComment[]> {
  const supabase = await supabaseServer();

  // 1) fetch comments
  const { data: rows, error } = await supabase
    .from("task_comments")
    .select("id, task_id, author_user_id, body, mentions, created_at")
    .eq("task_id", taskId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  const comments = (rows ?? []) as TaskComment[];

  // 2) fetch authors from user_profiles by auth_user_id
  const authorIds = Array.from(
    new Set(comments.map((c) => c.author_user_id).filter(Boolean))
  );

  let authorMap = new Map<
    string,
    { display_name: string | null; handle: string | null }
  >();

  if (authorIds.length) {
    const { data: authors, error: aErr } = await supabase
      .from("user_profiles")
      .select("auth_user_id, display_name, handle")
      .in("auth_user_id", authorIds);

    if (aErr) throw new Error(aErr.message);

    authorMap = new Map(
      (authors ?? []).map((a: any) => [
        a.auth_user_id as string,
        { display_name: a.display_name ?? null, handle: a.handle ?? null },
      ])
    );
  }

  // 3) merge
  return comments.map((c) => ({
    ...c,
    author: authorMap.get(c.author_user_id) ?? null,
  }));
}

export async function createTaskComment(input: { task_id: string; body: string }) {
  const supabase = await supabaseServer();

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) throw new Error("Not authenticated");

  const body = (input.body ?? "").trim();
  if (!body) return null;

  // 1) Extract handles
  const handles = extractMentionHandles(body);

  // 2) Map handles -> auth_user_id via user_profiles.handle
  let mentionedAuthUserIds: string[] = [];

  if (handles.length) {
    const { data: people, error: peopleErr } = await supabase
      .from("user_profiles")
      .select("auth_user_id, handle")
      .in("handle", handles)
      .not("auth_user_id", "is", null);

    if (peopleErr) throw new Error(peopleErr.message);

    const map = new Map(
      (people ?? [])
        .filter((p: any) => p.handle && p.auth_user_id)
        .map((p: any) => [
          String(p.handle).toLowerCase(),
          p.auth_user_id as string,
        ])
    );

    mentionedAuthUserIds = handles
      .map((h) => map.get(h))
      .filter(Boolean) as string[];

    // de-dupe + don't mention yourself
    mentionedAuthUserIds = Array.from(new Set(mentionedAuthUserIds)).filter(
      (id) => id !== user.id
    );
  }

  // 3) Insert comment
  const { data: comment, error: insErr } = await supabase
    .from("task_comments")
    .insert({
      task_id: input.task_id,
      author_user_id: user.id, // auth user id
      body,
      mentions: mentionedAuthUserIds, // auth user ids
    })
    .select("id, task_id, author_user_id, body, mentions, created_at")
    .single();

  if (insErr) throw new Error(insErr.message);

  // 4) Create notification_events (optional but recommended)
  await supabase.from("notification_events").insert([
    {
      event_type: "task.commented",
      actor_user_id: user.id,
      entity_type: "task",
      entity_id: input.task_id,
      payload: { comment_id: comment.id, preview: body.slice(0, 140) },
    },
    ...mentionedAuthUserIds.map((mentionedId) => ({
      event_type: "task.mentioned",
      actor_user_id: user.id,
      entity_type: "task",
      entity_id: input.task_id,
      payload: { comment_id: comment.id, mentioned_user_id: mentionedId },
    })),
  ]);

  revalidatePath("/tasks");
  return comment;
}
