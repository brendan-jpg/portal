"use client";

import * as React from "react";
import TaskFilters, {
  type DateSortKey,
  type StatusKey,
} from "@/components/tasks/TaskFilters";
import TasksList from "@/components/tasks/TasksList";

import type { Task, Option, TaskSection } from "@/lib/tasks/types";
import { createTask, patchTask, createTaskSection, patchTaskSection } from "@/lib/tasks/actions";
import { saveSectionTemplate } from "@/lib/tasks/templates/actions";

import TaskDetailsModule from "./TaskDetailsModule";
import TemplatesModal from "./TemplatesModal";
import { useOutsideClick } from "@/components/shared/useOutsideClick";
import { ToolbarLeftInline } from "../toolbar/left/ToolbarLeftInline";
import ButtonSwitch from "../ui/ButtonSwitch";

type Props = {
  tasks: Task[];
  sections: TaskSection[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  roleSlug?: string | null;
};

type CreateMode = "section" | "task";

function makeDraftTask(initialName: string, sectionId?: string | null): Task {
  const seed = (initialName ?? "").trim();

  return {
    id: "draft",

    // optional fallback title
    name: seed ? seed : null,

    project_id: null,
    section_id: sectionId ?? null,

    quantity: null,
    due_date: null,
    date_completed: null,
    frequency: "none",

    // ✅ important: seed the actual display "task name" field
    task_type_id: null,
    task_type_custom: seed ? seed : null,

    description: null,
    completed: false,

    time_hour: "0",
    time_minute: "0",

    owner_user_id: null,
    completed_by_user_id: null,

    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),

    // denormalized helpers (optional)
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

  // create bar
  const [createMode, setCreateMode] = React.useState<CreateMode>("task");
  const [createName, setCreateName] = React.useState("");

  // right rail modes
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(
    null
  );
  const [creating, setCreating] = React.useState(false);

  // templates modal
  const [templatesModalOpen, setTemplatesModalOpen] = React.useState(false);

  // refs MUST be declared before any hook uses them
  const createBarRef = React.useRef<HTMLDivElement | null>(null);
  const railRef = React.useRef<HTMLElement | null>(null);

  // create draft (only used when `creating`)
  const [draftTask, setDraftTask] = React.useState<Task>(() => makeDraftTask(""));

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
        await patchTask(taskId, patch);
      } catch (e) {
        console.error("patchTask failed", e);
      }
    },
    []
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
        // keep name as a fallback title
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
      setCreateName("");
      return created;
    },
    [taskTypeOptions]
  );

  // ✅ Add task to specific section
  const handleAddTaskToSection = React.useCallback((sectionId: string | null) => {
    setDraftTask(makeDraftTask("", sectionId));
    setCreating(true);
    setSelectedTaskId(null);
  }, []);

  // ✅ Duplicate section (with all its tasks)
  const handleDuplicateSection = React.useCallback(async (sectionId: string) => {
    try {
      const section = sections.find((s) => s.id === sectionId);
      if (!section) return;

      // Create new section with " (Copy)" suffix
      const newSection = await createTaskSection({
        name: `${section.name} (Copy)`,
        project_id: section.project_id,
        sort_order: section.sort_order + 1,
      });

      setSections((prev) => [...prev, newSection]);

      // Duplicate all tasks in this section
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
          section_id: newSection.id, // Assign to new section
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

    const sectionTasks = tasks.filter((t) => t.section_id === sectionId);
    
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

  // Outside click closes the rail ONLY when viewing a selected task (not while creating)
  // and ignore clicks on the create bar so it doesn't fight with create flow.
  useOutsideClick(
    railRef,
    () => {
      setSelectedTaskId(null);
    },
    {
      enabled: !creating && !!selectedTaskId,
      ignoreRefs: [createBarRef],
    }
  );

  // toolbar filters (memoized to avoid toolbar loop)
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

  const isTask = createMode === "task";
  const placeholder = isTask ? "Task name" : "Section name";

  const commitCreateBar = React.useCallback(async () => {
    const name = (createName ?? "").trim();
    if (!name) return;

    if (createMode === "section") {
      try {
        const created = await createTaskSection({ name, project_id: null });
        setSections((prev) => [created, ...prev]);
        setCreateName("");
      } catch (e) {
        console.error("createTaskSection failed", e);
      }
      return;
    }

    // task create => open right rail in create mode using TaskDetailsModule
    setDraftTask(makeDraftTask(name));
    setCreating(true);
    setSelectedTaskId(null);
  }, [createName, createMode]);

  const handleTemplateLoaded = React.useCallback(() => {
    // Refresh the page to show newly created section and tasks
    window.location.reload();
  }, []);

  return (
    <div className="page-grid" data-entity="task">
      <ToolbarLeftInline>{toolbarFilters}</ToolbarLeftInline>

      <div className="page-main">
        <div className="tasks-createBar" ref={createBarRef}>
          <ButtonSwitch
            value={isTask}
            onChange={(next) => {
              setCreateMode(next ? "task" : "section");
              setCreateName("");
            }}
            leftLabel="New section"
            rightLabel="New task"
            ariaLabel="Create type"
            className="tasks-createBar__switch"
          />

          <div className="tasks-createBar__field">
            <input
              className="input"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              placeholder={placeholder}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitCreateBar();
                }
              }}
              onBlur={() => commitCreateBar()}
            />
          </div>

          <button
            type="button"
            className="btn btn--outline"
            onClick={() => setTemplatesModalOpen(true)}
          >
            Load Template
          </button>
        </div>

        <div className="task-card-grid">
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
              setSelectedTaskId(id);
            }}
            onAddTaskToSection={handleAddTaskToSection}
            onDuplicateSection={handleDuplicateSection}
            onRenameSection={handleRenameSection}
            onSaveAsTemplate={handleSaveAsTemplate}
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
              // create-mode draft patch
              setDraftTask((prev) => ({ ...prev, ...patch } as Task));
            }}
            mode="create"
            onCreate={async () => {
              await handleCreateTask(draftTask);
            }}
            onCancelCreate={() => setCreating(false)}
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
    </div>
  );
}