"use client";

import * as React from "react";

import InlineProjectCardClient from "@/components/projects/InlineProjectCardClient";
import TasksList from "@/components/tasks/TasksList";
import TaskDetailsModule from "@/components/tasks/TaskDetailsModule";
import TemplatesModal from "@/components/tasks/TemplatesModal";
import DeleteSectionModal from "@/components/tasks/DeleteSectionModal";

import CycleReportingModule from "@/components/projects/CycleReportingModule";

import Switch from "@/components/ui/Switch";
import { useOutsideClick } from "@/components/shared/useOutsideClick";

import type { Task, TaskSection } from "@/lib/tasks/types";
import type { Project } from "@/lib/projects/types";
import type { ProjectDeliverable } from "@/lib/deliverables/types";

// ✅ NEW: types for cycle work completed groups + assignment rows
import type { CompletedTaskLinksGroup } from "@/lib/tasks/work-completed/queries";
import type { CycleAssignedTaskLinkRow } from "@/lib/tasks/deliverables/cycle-links/queries";

// ✅ type for deliverableGroups rows
type ProjectDeliverableGroup = {
  id: string;
  project_id: string;
  task_group_id: string;
  sort_index: number;
  created_at: string;
};

import {
  createTask,
  patchTask,
  createTaskSection,
  patchTaskSection,
  deleteTaskSection,
} from "@/lib/tasks/actions";

import {
  createDeliverable,
  patchDeliverable,
  deleteDeliverable,
  createDeliverableGroup,
  deleteDeliverableGroup,
  reorderDeliverableGroups,
} from "@/lib/deliverables/actions";

type Option = { id: string; label: string };

type LatestCycle = {
  id: string;
  company_id: string;
  project_id: string;
  cycle_index: number;

  period_start: string | null;
  period_end: string | null;

  report?: {
    video_url?: string | null;
    pdf_file?: {
      id: string;
      bucket: string;
      path: string;
    } | null;
  } | null;
};

type Props = {
  project: Project;
  companyOptions: Option[];
  serviceCategoryOptions: Option[];

  openTasks: Task[];
  closedTasks: Task[];
  sections: TaskSection[];

  projectOptions: Option[];
  ownerOptions: Option[];

  /** label must be task_types.name */
  taskTypeOptions: Option[];

  /** all global task_groups, used for picker labels */
  taskGroupOptions: Option[];

  roleSlug?: string | null;

  latestCycle: LatestCycle | null;

  // Deliverables
  deliverables: ProjectDeliverable[];

  // ✅ Deliverables Builder Groups (persisted)
  deliverableGroups: ProjectDeliverableGroup[];
    currentVideoUrl?: string | null;

  // ✅ NEW: completed task link groups + existing assignments for latestCycle
  completedTaskLinks: CompletedTaskLinksGroup[];
  assignedTaskLinks: CycleAssignedTaskLinkRow[];
};

type RailMode = "report" | "task";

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

export default function ProjectTasksPageClient({
  project,
  companyOptions,
  serviceCategoryOptions,

  openTasks: initialOpenTasks,
  closedTasks: initialClosedTasks,
  sections: initialSections,

  projectOptions,
  ownerOptions,
  taskTypeOptions,
  taskGroupOptions,
  roleSlug,
  currentVideoUrl,

  latestCycle,

  deliverables: initialDeliverables,
  deliverableGroups: initialDeliverableGroups,

  // ✅ NEW
  completedTaskLinks,
  assignedTaskLinks,
}: Props) {
  // Tasks state
  const [openTasks, setOpenTasks] = React.useState<Task[]>(initialOpenTasks ?? []);
  const [closedTasks, setClosedTasks] = React.useState<Task[]>(initialClosedTasks ?? []);
  const [sections, setSections] = React.useState<TaskSection[]>(initialSections ?? []);

  React.useEffect(() => setOpenTasks(initialOpenTasks ?? []), [initialOpenTasks]);
  React.useEffect(() => setClosedTasks(initialClosedTasks ?? []), [initialClosedTasks]);
  React.useEffect(() => setSections(initialSections ?? []), [initialSections]);

  // Deliverables state
  const [deliverables, setDeliverables] = React.useState<ProjectDeliverable[]>(
    initialDeliverables ?? []
  );
  React.useEffect(() => setDeliverables(initialDeliverables ?? []), [initialDeliverables]);

  // ✅ Deliverables Builder Groups state
  const [deliverableGroups, setDeliverableGroups] = React.useState<ProjectDeliverableGroup[]>(
    initialDeliverableGroups ?? []
  );
  React.useEffect(
    () => setDeliverableGroups(initialDeliverableGroups ?? []),
    [initialDeliverableGroups]
  );

  // Rail state
  const [railMode, setRailMode] = React.useState<RailMode>("report");
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);

  // Toggle: tasks vs sections mode
  const [creatingSection, setCreatingSection] = React.useState(false);

  /**
   * ✅ Toggle: Due vs Done tasks (semantics)
   * - false = Due (open tasks)
   * - true  = Done (closed tasks)
   */
  const [showDoneTasks, setShowDoneTasks] = React.useState(false);

  // Inline task creation
  const [draftTaskName, setDraftTaskName] = React.useState("");
  const [draftTaskDueDate, setDraftTaskDueDate] = React.useState<Date | null>(null);

  // Modals
  const [templatesModalOpen, setTemplatesModalOpen] = React.useState(false);
  const [deleteSectionModalOpen, setDeleteSectionModalOpen] = React.useState(false);
  const [sectionToDelete, setSectionToDelete] = React.useState<{
    id: string;
    name: string;
    taskCount: number;
  } | null>(null);

  // Rail ref
  const railRef = React.useRef<HTMLElement | null>(null);

  // ✅ FIX: Prevent double-firing of task creation
  const isSavingRef = React.useRef(false);

  // Draft task
  const [draftTask, setDraftTask] = React.useState<Task>(() => makeDraftTask(project.id, null));

  // Selected task
  const selectedTask = React.useMemo(() => {
    if (!selectedTaskId) return null;
    return (
      openTasks.find((t) => t.id === selectedTaskId) ??
      closedTasks.find((t) => t.id === selectedTaskId) ??
      null
    );
  }, [selectedTaskId, openTasks, closedTasks]);

  // Outside click: if viewing task module with a selected task, click out -> return to report
  useOutsideClick(
    railRef,
    () => {
      if (railMode === "task") {
        setSelectedTaskId(null);
        setRailMode("report");
      }
    },
    {
      enabled: !creating && !!selectedTaskId && railMode === "task",
    }
  );

  function startCreatingSection() {
    setCreatingSection(true);
    setCreating(false);
    setSelectedTaskId(null);
    setRailMode("task");
  }

  function startCreatingTask(sectionId?: string | null) {
    setCreating(true);
    setCreatingSection(false);
    setSelectedTaskId(null);
    setRailMode("task");
    setDraftTaskName("");
    setDraftTaskDueDate(null);
    setDraftTask(makeDraftTask(project.id, sectionId ?? null));
  }

  // ✅ FIX: Delegate to handleCreateTask instead of creating separately
  async function handleSaveInlineTask(name: string, dueDate: Date | null) {
    if (isSavingRef.current) return;

    const trimmedName = (name ?? "").trim();
    if (!trimmedName && !draftTask.task_type_id && !draftTask.task_type_custom) {
      handleCancelInlineTask();
      return;
    }

    // Merge inline values into draftTask and use single creation path
    const merged: Task = {
      ...draftTask,
      name: trimmedName || draftTask.name,
      task_type_custom: draftTask.task_type_custom || trimmedName || null,
      due_date: dueDate ? toYmdFromDate(dueDate) : draftTask.due_date,
    };

    await handleCreateTask(merged);
  }

  // ✅ FIX: Also reset creating state
  function handleCancelInlineTask() {
    setDraftTaskName("");
    setDraftTaskDueDate(null);
    setCreating(false);
    setRailMode("report");
  }

  // ✅ FIX: Guard against double-firing and reset all inline state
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
      setSelectedTaskId(created.id);
      setRailMode("task");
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
      setSelectedTaskId(null);
      setRailMode("report");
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
      project_id: project.id,
      name: "Untitled section",
    });

    setSections((prev) => [...prev, created]);
    setCreatingSection(false);
  }

  // Deliverable handlers
  async function handleCreateDeliverable(input: { project_id: string; task_group_id?: string | null }) {
    const created = await createDeliverable(input);
    setDeliverables((prev) => [...prev, created]);
    return created;
  }

  async function handlePatchDeliverable(
    deliverableId: string,
    patch: Partial<ProjectDeliverable>
  ) {
    setDeliverables((prev) => prev.map((d) => (d.id === deliverableId ? { ...d, ...patch } : d)));
    const saved = await patchDeliverable(deliverableId, patch);
    setDeliverables((prev) => prev.map((d) => (d.id === deliverableId ? saved : d)));
    return saved;
  }

  async function handleDeleteDeliverable(deliverableId: string) {
    await deleteDeliverable(deliverableId);
    setDeliverables((prev) => prev.filter((d) => d.id !== deliverableId));
  }

  async function handleCreateDeliverableGroup(input: { project_id: string; task_group_id: string }) {
    const created = await createDeliverableGroup(input);
    setDeliverableGroups((prev) => [...prev, created]);
    return created;
  }

  async function handleDeleteDeliverableGroup(input: {
    project_id: string;
    task_group_id: string;
    deleteItems?: boolean;
  }) {
    await deleteDeliverableGroup(input);
    setDeliverableGroups((prev) => prev.filter((g) => g.task_group_id !== input.task_group_id));

    if (input.deleteItems) {
      setDeliverables((prev) => prev.filter((d) => d.task_group_id !== input.task_group_id));
    }
  }

  async function handleReorderDeliverableGroups(input: {
    project_id: string;
    ordered_group_ids: string[];
  }) {
    await reorderDeliverableGroups(input);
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
    const taskCount = [...openTasks, ...closedTasks].filter((t) => t.section_id === section.id).length;

    setSectionToDelete({
      id: section.id,
      name: section.name ?? "Untitled section",
      taskCount,
    });
    setDeleteSectionModalOpen(true);
  }

  // Extract current report URLs from latestCycle
  const currentPdfUrl = React.useMemo(() => {
    if (!latestCycle?.report?.pdf_file) return null;
    return null;
  }, [latestCycle]);


  return (
    <div className="page-grid" data-entity="project">
      {/* MAIN */}
      <div className="page-main">
        <InlineProjectCardClient
          project={project}
          companyOptions={companyOptions}
          serviceCategoryOptions={serviceCategoryOptions}
        />

        <div className="divider-2" role="separator" />

        <div data-entity="task" className="section-label">
          <span className="related-section-label__text">Project tasks</span>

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
              setSelectedTaskId(id);
              setCreating(false);
              setCreatingSection(false);
              setRailMode("task");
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
                project_id: project.id,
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
      </div>

      {/* SIDE */}
      <aside className="page-side" id="tasks-rail" ref={railRef}>
        {creating ? (
          <div data-entity="task">
            <TaskDetailsModule
              key="draft"
              task={draftTask}
              sections={sections}
              projectOptions={projectOptions}
              ownerOptions={ownerOptions}
              taskTypeOptions={taskTypeOptions}
              roleSlug={roleSlug}
              onPatchTask={(_taskId, patch) => setDraftTask((prev) => ({ ...prev, ...patch }))}
              mode="create"
              onCreate={async () => {
                await handleCreateTask(draftTask);
              }}
              onCancelCreate={() => {
                setCreating(false);
                setRailMode("report");
              }}
            />
          </div>
        ) : selectedTask ? (
          <TaskDetailsModule
            key={selectedTask.id}
            task={selectedTask}
            sections={sections}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
            roleSlug={roleSlug}
            onPatchTask={onPatchTask}
            mode="edit"
          />
        ) : latestCycle ? (
          <CycleReportingModule
            key={latestCycle?.id || "no-cycle"}
            projectId={project.id}
            companyId={latestCycle.company_id}
            deliverables={deliverables}
            deliverableGroups={deliverableGroups}
            taskGroupOptions={taskGroupOptions}
            taskTypeOptions={taskTypeOptions}
            cycle={{
              id: latestCycle.id, // ✅ IMPORTANT
              cycle_index: latestCycle.cycle_index,
              period_start: latestCycle.period_start,
              period_end: latestCycle.period_end,
            }}
            completedTaskLinks={completedTaskLinks} // ✅ NEW
            assignedTaskLinks={assignedTaskLinks}   // ✅ NEW
            onCreateDeliverable={handleCreateDeliverable}
            onPatchDeliverable={handlePatchDeliverable}
            onDeleteDeliverable={handleDeleteDeliverable}
            onCreateDeliverableGroup={handleCreateDeliverableGroup}
            onDeleteDeliverableGroup={handleDeleteDeliverableGroup}
            onReorderDeliverableGroups={handleReorderDeliverableGroups}
            currentPdfUrl={currentPdfUrl}
            currentVideoUrl={currentVideoUrl}
          />
        ) : (
          <div className="muted">No cycle found.</div>
        )}
      </aside>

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
    </div>
  );
}