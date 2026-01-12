// lib/tasks/templates/actions.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";
import { createTask, createTaskSection } from "@/lib/tasks/actions";
import type { Task, TaskSection } from "@/lib/tasks/types";

export type SectionTemplate = {
  id: string;
  name: string;
  section_name: string;
  user_id: string;
  template_data: {
    section: {
      name: string;
      sort_order: number;
    };
    tasks: Array<{
      name: string | null;
      quantity: number | null;
      frequency: string | null;
      task_type_id: string | null;
      task_type_custom: string | null;
      description: string | null;
      time_hour: string | null;
      time_minute: string | null;
    }>;
  };
  created_at: string;
};

/**
 * Save a section and its tasks as a template
 */
export async function saveSectionTemplate(input: {
  sectionId: string;
  templateName: string;
  tasks: Task[];
  section: TaskSection;
}) {
  const supabase = await supabaseServer();

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) throw new Error("Not authenticated");

  const { sectionId, templateName, tasks, section } = input;

  // Filter tasks that belong to this section
  const sectionTasks = tasks.filter((t) => t.section_id === sectionId);

  // Build template data (excluding IDs and user-specific data)
  const templateData = {
    section: {
      name: section.name ?? "Untitled Section",
      sort_order: section.sort_order ?? 0,
    },
    tasks: sectionTasks.map((t) => ({
      name: t.name ?? null,
      quantity: t.quantity ?? null,
      frequency: t.frequency ?? null,
      task_type_id: t.task_type_id ?? null,
      task_type_custom: t.task_type_custom ?? null,
      description: t.description ?? null,
      time_hour: t.time_hour ?? null,
      time_minute: t.time_minute ?? null,
    })),
  };

  const { data, error } = await supabase
    .from("section_templates")
    .insert({
      name: templateName.trim() || `${section.name} Template`,
      section_name: section.name ?? "Untitled Section",
      user_id: user.id,
      template_data: templateData,
    })
    .select("id, name, section_name, user_id, template_data, created_at")
    .single();

  if (error) throw new Error(error.message);

  return data as SectionTemplate;
}

/**
 * List all templates for the current user
 */
export async function listSectionTemplates(): Promise<SectionTemplate[]> {
  const supabase = await supabaseServer();

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("section_templates")
    .select("id, name, section_name, user_id, template_data, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []) as SectionTemplate[];
}

/**
 * Load a template and create a new section with tasks
 */
export async function loadSectionTemplate(templateId: string): Promise<{
  section: TaskSection;
  tasks: Task[];
}> {
  const supabase = await supabaseServer();

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) throw new Error("Not authenticated");

  // Fetch the template
  const { data: template, error: fetchErr } = await supabase
    .from("section_templates")
    .select("id, name, section_name, user_id, template_data, created_at")
    .eq("id", templateId)
    .eq("user_id", user.id)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  if (!template) throw new Error("Template not found");

  const templateData = template.template_data as SectionTemplate["template_data"];

  // Create the section
  const newSection = await createTaskSection({
    name: templateData.section.name,
    project_id: null,
    sort_order: templateData.section.sort_order,
  });

  // Create the tasks
  const createdTasks: Task[] = [];

  for (const taskData of templateData.tasks) {
    const task = await createTask({
      name: taskData.name ?? null,
      section_id: newSection.id,
      project_id: null,
      quantity: taskData.quantity ?? null,
      frequency: taskData.frequency ?? null,
      task_type_id: taskData.task_type_id ?? null,
      task_type_custom: taskData.task_type_custom ?? null,
      description: taskData.description ?? null,
      time_hour: taskData.time_hour ?? "0",
      time_minute: taskData.time_minute ?? "0",
      owner_user_id: null, // Don't assign owner from template
    });

    createdTasks.push(task);
  }

  return {
    section: newSection,
    tasks: createdTasks,
  };
}

/**
 * Delete a template
 */
export async function deleteSectionTemplate(templateId: string) {
  const supabase = await supabaseServer();

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("section_templates")
    .delete()
    .eq("id", templateId)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  return { ok: true };
}