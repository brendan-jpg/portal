"use client";

import * as React from "react";
import TaskFilters, {
  type DateSortKey,
  type StatusKey,
} from "@/components/tasks/TaskFilters";
import TasksList from "@/components/tasks/TasksList";

import type { Task, Option, TaskSection } from "@/lib/tasks/types";
import { createTask, patchTask, createTaskSection, patchTaskSection, deleteTaskSection } from "@/lib/tasks/actions";
import { saveSectionTemplate } from "@/lib/tasks/templates/actions";

import TaskDetailsModule from "./TaskDetailsModule";
import TemplatesModal from "./TemplatesModal";
import DeleteSectionModal from "./DeleteSectionModal";
import { useOutsideClick } from "@/components/shared/useOutsideClick";
import { ToolbarLeftInline } from "../toolbar/left/ToolbarLeftInline";

type Props = {
  tasks: Task[];
  sections: TaskSection[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  roleSlug?: string | null;
};

function makeDraftTask(sectionId?: string | null): Task {
  return {
    id: "draft",
    name: null,
    project_id: null,
    section_id: sectionId ?? null,
    quantity: null,
    due_date: null,
    date_completed: null,
    frequency: "none",
    task_type_id: null,
    task_type_custom: null,
    description: null,
    completed: false,
    time_hour: "0",
    time_minute: "0",
    owner_user_id: null,
    completed_by_user_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    project_name: null,
    task_type_name: null,
  };
}

export default function TasksClient({
  tasks: initialTasks,
  sections: initialSections,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  roleSlug,
}: Props) {
  const [tasks, setTasks] = React.useState<Task[]>(initialTasks ?? []);
  React.useEffect(() => setTasks(initialTasks ?? []), [initialTasks]);

  const [sections, setSections] = React.useState<TaskSection[]>(
    initialSections ?? []
  );
  React.useEffect(() => setSections(initialSections ?? []), [initialSections]);

  // filters
  const [dateSort, setDateSort] = React.useState<DateSortKey>("soonest");
  const [status, setStatus] = React.useState<StatusKey>("open");
  const [projectId, setProjectId] = React.useState("all");
  const [assigneeId, setAssigneeId] = React.useState("all");

  const clearFilters = React.useCallback(() => {
    setDateSort("soonest");
    setStatus("open");
    setProjectId("all");
    setAssigneeId("all");
  }, []);

  // right rail modes
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);

  // inline creation state
  const [creatingSection, setCreatingSection] = React.useState(false);
  const [creatingTask, setCreatingTask] = React.useState(false);

  // templates modal
  const [templatesModalOpen, setTemplatesModalOpen] = React.useState(false);

  // delete section modal
  const [deleteSectionModalOpen, setDeleteSectionModalOpen] = React.useState(false);
  const [sectionToDelete, setSectionToDelete] = React.useState<TaskSection | null>(null);

  // refs
  const railRef = React.useRef<HTMLElement | null>(null);

  // create draft (only used when `creating`)
  const [draftTask, setDraftTask] = React.useState<Task>(() => makeDraftTask());

  const filteredTasks = React.useMemo(() => {
    let list = [...tasks];

    list = list.filter((t) =>
      status === "open" ? t.completed === false : t.completed === true
    );

    if (projectId !== "all") {
      list = list.filter(
        (t) => String(t.project_id ?? "") === String(projectId)
      );
    }

    if (assigneeId !== "all") {
      list = list.filter(
        (t) => String(t.owner_user_id ?? "") === String(assigneeId)
      );
    }

    list.sort((a, b) => {
      const da = a.due_date ? new Date(a.due_date).getTime() : null;
      const db = b.due_date ? new Date(b.due_date).getTime() : null;

      if (da === null && db === null) return 0;
      if (da === null) return 1;
      if (db === null) return -1;

      return dateSort === "soonest" ? da - db : db - da;
    });

    return list;
  }, [tasks, status, projectId, assigneeId, dateSort]);

  const selectedTask = React.useMemo(() => {
    if (!selectedTaskId) return null;
    return filteredTasks.find((t) => t.id === selectedTaskId) ?? null;
  }, [selectedTaskId, filteredTasks]);

  React.useEffect(() => {
    if (!selectedTaskId) return;
    const stillExists = filteredTasks.some((t) => t.id === selectedTaskId);
    if (!stillExists) setSelectedTaskId(null);
  }, [filteredTasks, selectedTaskId]);

  const onPatchTask = React.useCallback(
    async (taskId: string, patch: Partial<Task>) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? ({ ...t, ...patch } as Task) : t))
      );
      try {
        await patchTask(taskId, patch, roleSlug);
      } catch (e) {
        console.error("patchTask failed", e);
      }
    },
    [roleSlug]
  );

  // ✅ Reorder sections (drag & drop)
const handleReorderSections = React.useCallback(
  async (next: TaskSection[]) => {
    // optimistic
    setSections(next);

    // persist only changes
    try {
      const prevById = new Map(sections.map((s) => [s.id, s]));

      await Promise.all(
        next.map((s, idx) => {
          const prev = prevById.get(s.id);
          if (!prev) return Promise.resolve();
          if ((prev.sort_order ?? 0) === idx) return Promise.resolve();
          return patchTaskSection(s.id, { sort_order: idx });
        })
      );

      // keep local state consistent with persisted indices
      setSections((prev) => prev.map((s, idx) => ({ ...s, sort_order: idx })));
    } catch (e) {
      console.error("Failed to reorder sections", e);
    }
  },
  [sections]
);


  const handleCreateTask = React.useCallback(
    async (draft: Task) => {
      const typeLabelFromId =
        draft.task_type_id
          ? taskTypeOptions.find(
              (o) => String(o.id) === String(draft.task_type_id)
            )?.label ?? null
          : null;

      const derivedName =
        (draft.name ?? "").trim() ||
        (draft.task_type_custom ?? "").trim() ||
        (typeLabelFromId ?? "").trim() ||
        null;

      const created = await createTask({
        name: derivedName,
        project_id: draft.project_id ?? null,
        section_id: draft.section_id ?? null,
        quantity: draft.quantity ?? null,
        due_date: draft.due_date ?? null,
        frequency: (draft as any).frequency ?? null,
        task_type_id: draft.task_type_id ?? null,
        task_type_custom: draft.task_type_custom ?? null,
        description: draft.description ?? null,
        owner_user_id: draft.owner_user_id ?? null,
        time_hour: draft.time_hour ?? "0",
        time_minute: draft.time_minute ?? "0",
      });

      setTasks((prev) => [created, ...prev]);
      setSelectedTaskId(created.id);
      setCreating(false);
      setCreatingTask(false);
      return created;
    },
    [taskTypeOptions]
  );

  // ✅ Add task to specific section
  const handleAddTaskToSection = React.useCallback((sectionId: string | null) => {
    setDraftTask(makeDraftTask(sectionId));
    setCreating(true);
    setCreatingTask(false);
    setSelectedTaskId(null);
  }, []);

  // ✅ Duplicate section (with all its tasks)
  const handleDuplicateSection = React.useCallback(async (sectionId: string) => {
    try {
      const section = sections.find((s) => s.id === sectionId);
      if (!section) return;

      const newSection = await createTaskSection({
        name: `${section.name} (Copy)`,
        project_id: section.project_id,
        sort_order: section.sort_order + 1,
      });

      setSections((prev) => [...prev, newSection]);

      const sectionTasks = tasks.filter((t) => t.section_id === sectionId);
      
      for (const task of sectionTasks) {
        const typeLabelFromId = task.task_type_id
          ? taskTypeOptions.find((o) => String(o.id) === String(task.task_type_id))?.label ?? null
          : null;

        const derivedName =
          (task.name ?? "").trim() ||
          (task.task_type_custom ?? "").trim() ||
          (typeLabelFromId ?? "").trim() ||
          null;

        const duplicated = await createTask({
          name: derivedName,
          project_id: task.project_id ?? null,
          section_id: newSection.id,
          quantity: task.quantity ?? null,
          due_date: task.due_date ?? null,
          frequency: task.frequency ?? null,
          task_type_id: task.task_type_id ?? null,
          task_type_custom: task.task_type_custom ?? null,
          description: task.description ?? null,
          owner_user_id: task.owner_user_id ?? null,
          time_hour: task.time_hour ?? "0",
          time_minute: task.time_minute ?? "0",
        });

        setTasks((prev) => [...prev, duplicated]);
      }
    } catch (e) {
      console.error("Failed to duplicate section", e);
      alert("Failed to duplicate section");
    }
  }, [sections, tasks, taskTypeOptions]);

  // ✅ Rename section
  const handleRenameSection = React.useCallback(async (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;

    const newName = prompt("Rename section:", section.name ?? "");
    if (!newName || newName.trim() === "") return;

    try {
      const updated = await patchTaskSection(sectionId, { name: newName.trim() });
      setSections((prev) =>
        prev.map((s) => (s.id === sectionId ? updated : s))
      );
    } catch (e) {
      console.error("Failed to rename section", e);
      alert("Failed to rename section");
    }
  }, [sections]);

  // ✅ Save section as template
  const handleSaveAsTemplate = React.useCallback(async (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;

    const templateName = prompt(
      "Name this template:",
      `${section.name} Template`
    );
    
    if (!templateName || templateName.trim() === "") return;

    try {
      await saveSectionTemplate({
        sectionId,
        templateName: templateName.trim(),
        tasks,
        section,
      });
      
      alert("Template saved successfully!");
    } catch (e) {
      console.error("Failed to save template", e);
      alert("Failed to save template");
    }
  }, [sections, tasks]);

  // ✅ Delete section
  const handleDeleteSection = React.useCallback(async (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;

    setSectionToDelete(section);
    setDeleteSectionModalOpen(true);
  }, [sections]);

  const confirmDeleteSection = React.useCallback(async (deleteTasks: boolean) => {
    if (!sectionToDelete) return;

    try {
      await deleteTaskSection(sectionToDelete.id, deleteTasks);
      
      setSections((prev) => prev.filter((s) => s.id !== sectionToDelete.id));
      
      if (deleteTasks) {
        setTasks((prev) => prev.filter((t) => t.section_id !== sectionToDelete.id));
      } else {
        setTasks((prev) =>
          prev.map((t) =>
            t.section_id === sectionToDelete.id ? { ...t, section_id: null } : t
          )
        );
      }

      setDeleteSectionModalOpen(false);
      setSectionToDelete(null);
    } catch (e) {
      console.error("Failed to delete section", e);
      alert("Failed to delete section");
    }
  }, [sectionToDelete]);

  // Outside click closes the rail
  useOutsideClick(
    railRef,
    () => {
      setSelectedTaskId(null);
    },
    {
      enabled: !creating && !!selectedTaskId,
    }
  );

  const toolbarFilters = React.useMemo(() => {
    return (
      <TaskFilters
        dateSort={dateSort}
        onDateSortChange={setDateSort}
        status={status}
        onStatusChange={setStatus}
        projectId={projectId}
        onProjectChange={setProjectId}
        assigneeId={assigneeId}
        onAssigneeChange={setAssigneeId}
        projectOptions={projectOptions}
        ownerOptions={ownerOptions}
        onClear={clearFilters}
      />
    );
  }, [dateSort, status, projectId, assigneeId, projectOptions, ownerOptions, clearFilters]);

  const handleTemplateLoaded = React.useCallback(() => {
    window.location.reload();
  }, []);

  // Start creating a new section inline
  const startCreatingSection = () => {
    setCreatingSection(true);
    setCreatingTask(false);
  };

  // Start creating a new task inline
  const startCreatingTask = () => {
    setCreatingTask(true);
    setCreatingSection(false);
    setDraftTask(makeDraftTask());
    setCreating(true);
    setSelectedTaskId(null);
  };

  const saveInlineTask = async () => {
    await handleCreateTask(draftTask);
  };

  const cancelInlineTask = () => {
    setCreatingTask(false);
    setCreating(false);
    setDraftTask(makeDraftTask());
  };

  function toYmdFromDate(d: Date) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function parseYmdToDate(ymd: unknown): Date | null {
    if (!ymd) return null;
    const s = String(ymd).slice(0, 10);
    const [y, m, d] = s.split("-").map((x) => Number(x));
    if (!y || !m || !d) return null;
    const dt = new Date(y, m - 1, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  return (
    <div className="page-grid" data-entity="task">
      <ToolbarLeftInline>{toolbarFilters}</ToolbarLeftInline>

      <div className="page-main">
        <div className="tasks-createBar">
          <div className="new-task-section-wrap">
            <button
              type="button"
              className="new-section-btn"
              onClick={startCreatingSection}
            >
              + section
            </button>

          <button
          data-entity="base"
            type="button"
            className="template-btn"
            onClick={() => setTemplatesModalOpen(true)}
          >
            + template
          </button>

          </div>
            <button
              type="button"
              className="new-task-btn"
              onClick={startCreatingTask}
            >
              + task
            </button>
        </div>

        <div className="task-section-grid">

          <TasksList
            tasks={filteredTasks}
            sections={sections}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
            roleSlug={roleSlug}
            onPatchTask={onPatchTask}
            selectedTaskId={selectedTaskId}
            onSelectTask={(id) => {
              setCreating(false);
              setCreatingTask(false);
              setSelectedTaskId(id);
            }}
            onAddTaskToSection={handleAddTaskToSection}
            onDuplicateSection={handleDuplicateSection}
            onRenameSection={handleRenameSection}
            onReorderSections={handleReorderSections}
            onSaveAsTemplate={handleSaveAsTemplate}
            onDeleteSection={handleDeleteSection}
            creatingSection={creatingSection}
            creatingTask={creatingTask}
            draftTaskName={draftTask.task_type_custom ?? ""}
            draftTaskDueDate={parseYmdToDate(draftTask.due_date)}
            onDraftTaskNameChange={(name) => {
              setDraftTask((prev) => ({ ...prev, task_type_custom: name }));
            }}
            onDraftTaskDueDateChange={(date) => {
              setDraftTask((prev) => ({ 
                ...prev, 
                due_date: date ? toYmdFromDate(date) : null 
              }));
            }}
            onSaveInlineTask={saveInlineTask}
            onCancelInlineTask={cancelInlineTask}
            onCreateSection={async (name) => {
              try {
                const created = await createTaskSection({ name, project_id: null });
                setSections((prev) => [created, ...prev]);
                setCreatingSection(false);
              } catch (e) {
                console.error("createTaskSection failed", e);
              }
            }}
            onCancelCreateSection={() => setCreatingSection(false)}
            railRef={railRef}
          />
        </div>
      </div>

      <aside className="page-side" id="tasks-rail" ref={railRef}>
        {creating ? (
          <TaskDetailsModule
            key="draft"
            task={draftTask}
            sections={sections}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
            roleSlug={roleSlug}
            onPatchTask={(taskId, patch) => {
              setDraftTask((prev) => ({ ...prev, ...patch } as Task));
            }}
            mode="create"
            onCreate={async () => {
              await handleCreateTask(draftTask);
            }}
            onCancelCreate={() => {
              setCreating(false);
              setCreatingTask(false);
            }}
          />
        ) : (
          <TaskDetailsModule
            key={selectedTask?.id ?? "none"}
            task={selectedTask}
            sections={sections}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
            roleSlug={roleSlug}
            onPatchTask={onPatchTask}
          />
        )}
      </aside>

      <TemplatesModal
        isOpen={templatesModalOpen}
        onClose={() => setTemplatesModalOpen(false)}
        onTemplateLoaded={handleTemplateLoaded}
      />

      <DeleteSectionModal
        isOpen={deleteSectionModalOpen}
        sectionName={sectionToDelete?.name ?? ""}
        taskCount={tasks.filter((t) => t.section_id === sectionToDelete?.id).length}
        onConfirm={confirmDeleteSection}
        onCancel={() => {
          setDeleteSectionModalOpen(false);
          setSectionToDelete(null);
        }}
      />
    </div>
  );
}