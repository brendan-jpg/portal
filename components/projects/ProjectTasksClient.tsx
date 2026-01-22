// components/projects/ProjectTasksClient.tsx
"use client";

import * as React from "react";

import TasksList from "@/components/tasks/TasksList";
import TemplatesModal from "@/components/tasks/TemplatesModal";
import DeleteSectionModal from "@/components/tasks/DeleteSectionModal";
import Switch from "@/components/ui/Switch";

import type { Task, TaskSection } from "@/lib/tasks/types";

import {
  createTask,
  patchTask,
  createTaskSection,
  deleteTaskSection,
  patchTaskSection,
} from "@/lib/tasks/actions";

type Option = { id: string; label: string };

type Props = {
  projectId: string;
  openTasks: Task[];
  closedTasks: Task[];
  sections: TaskSection[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  roleSlug?: string | null;

  // Rail communication
  selectedTaskId?: string | null;
  onSelectTask?: (taskId: string | null) => void;
  onCreatingChange?: (creating: boolean) => void;
  onStartCreatingTask?: (sectionId: string | null) => void;
  railRef?: React.RefObject<HTMLElement | null>;
};

function makeDraftTask(projectId: string, sectionId?: string | null): Task {
  return {
    id: "draft",
    name: null,
    project_id: projectId,
    section_id: sectionId ?? null,
    quantity: null,
    due_date: null,
    date_completed: null,
    frequency: "none",
    description: null,
    completed: false,
    time_hour: "0",
    time_minute: "0",
    owner_user_id: null,
    completed_by_user_id: null,
    task_type_id: null,
    task_type_custom: null,
    task_group_id: null,
    recurring_from_task_id: null,
    sort_index: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  } as Task;
}

function toYmdFromDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function ProjectTasksClient({
  projectId,
  openTasks: initialOpenTasks,
  closedTasks: initialClosedTasks,
  sections: initialSections,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  roleSlug,
  selectedTaskId,
  onSelectTask,
  onCreatingChange,
  onStartCreatingTask,
  railRef,
}: Props) {
  // Tasks state
  const [openTasks, setOpenTasks] = React.useState<Task[]>(initialOpenTasks ?? []);
  const [closedTasks, setClosedTasks] = React.useState<Task[]>(initialClosedTasks ?? []);
  const [sections, setSections] = React.useState<TaskSection[]>(initialSections ?? []);

  React.useEffect(() => setOpenTasks(initialOpenTasks ?? []), [initialOpenTasks]);
  React.useEffect(() => setClosedTasks(initialClosedTasks ?? []), [initialClosedTasks]);
  React.useEffect(() => setSections(initialSections ?? []), [initialSections]);

  // Local UI state
  const [creating, setCreating] = React.useState(false);
  const [creatingSection, setCreatingSection] = React.useState(false);
  const [showDoneTasks, setShowDoneTasks] = React.useState(false);

  // Inline task creation
  const [draftTaskName, setDraftTaskName] = React.useState("");
  const [draftTaskDueDate, setDraftTaskDueDate] = React.useState<Date | null>(null);
  const [draftTask, setDraftTask] = React.useState<Task>(() => makeDraftTask(projectId, null));

  // Modals
  const [templatesModalOpen, setTemplatesModalOpen] = React.useState(false);
  const [deleteSectionModalOpen, setDeleteSectionModalOpen] = React.useState(false);
  const [sectionToDelete, setSectionToDelete] = React.useState<{
    id: string;
    name: string;
    taskCount: number;
  } | null>(null);

  // Prevent double-firing
  const isSavingRef = React.useRef(false);

  // Notify parent of creating state changes
  React.useEffect(() => {
    onCreatingChange?.(creating);
  }, [creating, onCreatingChange]);

  function startCreatingSection() {
    setCreatingSection(true);
    setCreating(false);
    onSelectTask?.(null);
  }

  function startCreatingTask(sectionId?: string | null) {
    setCreating(true);
    setCreatingSection(false);
    onSelectTask?.(null);
    setDraftTaskName("");
    setDraftTaskDueDate(null);
    setDraftTask(makeDraftTask(projectId, sectionId ?? null));
    onStartCreatingTask?.(sectionId ?? null);
  }

  async function handleSaveInlineTask(name: string, dueDate: Date | null) {
    if (isSavingRef.current) return;

    const trimmedName = (name ?? "").trim();
    if (!trimmedName && !draftTask.task_type_id && !draftTask.task_type_custom) {
      handleCancelInlineTask();
      return;
    }

    const merged: Task = {
      ...draftTask,
      name: trimmedName || draftTask.name,
      task_type_custom: draftTask.task_type_custom || trimmedName || null,
      due_date: dueDate ? toYmdFromDate(dueDate) : draftTask.due_date,
    };

    await handleCreateTask(merged);
  }

  function handleCancelInlineTask() {
    setDraftTaskName("");
    setDraftTaskDueDate(null);
    setCreating(false);
  }

  async function handleCreateTask(draft: Task) {
    if (isSavingRef.current) return;
    isSavingRef.current = true;

    try {
      const created = await createTask({
        name: draft.name,
        project_id: draft.project_id,
        section_id: draft.section_id,
        quantity: draft.quantity,
        due_date: draft.due_date,
        frequency: draft.frequency,
        description: draft.description,
        owner_user_id: draft.owner_user_id,
        task_type_id: draft.task_type_id,
        task_type_custom: draft.task_type_custom,
      });

      setOpenTasks((prev) => [created, ...prev]);
      setCreating(false);
      setDraftTaskName("");
      setDraftTaskDueDate(null);
      onSelectTask?.(created.id);
    } finally {
      isSavingRef.current = false;
    }
  }

  async function onPatchTask(taskId: string, patch: Partial<Task>) {
    const existing =
      openTasks.find((t) => t.id === taskId) ?? closedTasks.find((t) => t.id === taskId);
    if (!existing) return;

    const next = { ...existing, ...patch };
    const isCompleted = next.completed ?? false;
    const wasCompleted = existing.completed ?? false;

    if (isCompleted && !wasCompleted) {
      setOpenTasks((prev) => prev.filter((t) => t.id !== taskId));
      setClosedTasks((prev) => [next, ...prev]);
      onSelectTask?.(null);
    } else if (!isCompleted && wasCompleted) {
      setClosedTasks((prev) => prev.filter((t) => t.id !== taskId));
      setOpenTasks((prev) => [next, ...prev]);
    } else if (isCompleted) {
      setClosedTasks((prev) => prev.map((t) => (t.id === taskId ? next : t)));
    } else {
      setOpenTasks((prev) => prev.map((t) => (t.id === taskId ? next : t)));
    }

    const saved = await patchTask(taskId, patch);

    if (saved.completed) {
      setClosedTasks((prev) => prev.map((t) => (t.id === taskId ? saved : t)));
    } else {
      setOpenTasks((prev) => prev.map((t) => (t.id === taskId ? saved : t)));
    }
  }

  async function handleCreateSection() {
    const created = await createTaskSection({
      scope: "project",
      project_id: projectId,
      name: "Untitled section",
    });

    setSections((prev) => [...prev, created]);
    setCreatingSection(false);
  }

  async function handlePatchSection(sectionId: string, patch: Partial<TaskSection>) {
    setSections((prev) => prev.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)));
    const saved = await patchTaskSection(sectionId, patch);
    setSections((prev) => prev.map((s) => (s.id === sectionId ? saved : s)));
  }

  async function handleDeleteSection(sectionId: string, deleteTasks: boolean) {
    await deleteTaskSection(sectionId);
    setSections((prev) => prev.filter((s) => s.id !== sectionId));

    if (deleteTasks) {
      setOpenTasks((prev) => prev.filter((t) => t.section_id !== sectionId));
      setClosedTasks((prev) => prev.filter((t) => t.section_id !== sectionId));
    } else {
      setOpenTasks((prev) =>
        prev.map((t) => (t.section_id === sectionId ? { ...t, section_id: null } : t))
      );
      setClosedTasks((prev) =>
        prev.map((t) => (t.section_id === sectionId ? { ...t, section_id: null } : t))
      );
    }

    setDeleteSectionModalOpen(false);
    setSectionToDelete(null);
  }

  function openDeleteSectionModal(section: TaskSection) {
    const taskCount = [...openTasks, ...closedTasks].filter(
      (t) => t.section_id === section.id
    ).length;

    setSectionToDelete({
      id: section.id,
      name: section.name ?? "Untitled section",
      taskCount,
    });
    setDeleteSectionModalOpen(true);
  }

  // Expose draft task and handlers for parent rail
  const selectedTask = React.useMemo(() => {
    if (!selectedTaskId) return null;
    return (
      openTasks.find((t) => t.id === selectedTaskId) ??
      closedTasks.find((t) => t.id === selectedTaskId) ??
      null
    );
  }, [selectedTaskId, openTasks, closedTasks]);

  return (
    <>
      <div data-entity="task" className="section-label">
        <div className="tasks-createBar">
          <div className="new-task-section-wrap">
            {creatingSection ? (
              <button className="new-section-btn" type="button" onClick={handleCreateSection}>
                + New section
              </button>
            ) : (
              <button type="button" className="new-section-btn" onClick={startCreatingSection}>
                + section
              </button>
            )}

            <button
              data-entity="base"
              type="button"
              className="template-btn"
              onClick={() => setTemplatesModalOpen(true)}
            >
              + template
            </button>
          </div>

          <button type="button" className="new-task-btn" onClick={() => startCreatingTask(null)}>
            + task
          </button>

          <Switch value={showDoneTasks} onChange={setShowDoneTasks} ariaLabel="Toggle due/done tasks" />
        </div>
      </div>

      <div className="task-section-grid">
        <TasksList
          tasks={showDoneTasks ? closedTasks : openTasks}
          projectOptions={projectOptions}
          ownerOptions={ownerOptions}
          taskTypeOptions={taskTypeOptions}
          roleSlug={roleSlug}
          sections={sections}
          selectedTaskId={selectedTaskId}
          onSelectTask={(id) => {
            onSelectTask?.(id);
            setCreating(false);
            setCreatingSection(false);
          }}
          onPatchTask={onPatchTask}
          creatingTask={creating}
          draftTaskName={draftTaskName}
          draftTaskDueDate={draftTaskDueDate}
          onDraftTaskNameChange={setDraftTaskName}
          onDraftTaskDueDateChange={setDraftTaskDueDate}
          onSaveInlineTask={() => handleSaveInlineTask(draftTaskName, draftTaskDueDate)}
          onCancelInlineTask={handleCancelInlineTask}
          creatingSection={creatingSection}
          onCreateSection={async (name) => {
            const created = await createTaskSection({
              scope: "project",
              project_id: projectId,
              name,
            });
            setSections((prev) => [...prev, created]);
            setCreatingSection(false);
          }}
          onCancelCreateSection={() => setCreatingSection(false)}
          railRef={railRef}
          onAddTaskToSection={(sectionId) => startCreatingTask(sectionId)}
          onDeleteSection={(sectionId) => {
            const section = sections.find((s) => s.id === sectionId);
            if (section) openDeleteSectionModal(section);
          }}
        />
      </div>

      {/* MODALS */}
      <TemplatesModal
        isOpen={templatesModalOpen}
        onClose={() => setTemplatesModalOpen(false)}
        onTemplateLoaded={() => {
          setTemplatesModalOpen(false);
          window.location.reload();
        }}
      />

      {sectionToDelete && (
        <DeleteSectionModal
          isOpen={deleteSectionModalOpen}
          sectionName={sectionToDelete.name}
          taskCount={sectionToDelete.taskCount}
          onConfirm={(deleteTasks) => {
            handleDeleteSection(sectionToDelete.id, deleteTasks);
          }}
          onCancel={() => {
            setDeleteSectionModalOpen(false);
            setSectionToDelete(null);
          }}
        />
      )}
    </>
  );
}

// Export types for parent component to use
export type { Task, TaskSection };