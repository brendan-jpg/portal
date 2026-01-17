"use client";

import * as React from "react";

import InlineProjectCardClient from "@/components/projects/InlineProjectCardClient";
import TasksList from "@/components/tasks/TasksList";
import TaskDetailsModule from "@/components/tasks/TaskDetailsModule";
import TemplatesModal from "@/components/tasks/TemplatesModal";
import DeleteSectionModal from "@/components/tasks/DeleteSectionModal";

import ReportPdfUpload from "@/components/reports/ReportPdfUpload";
import ReportVideoUpload from "@/components/reports/ReportVideoUpload";
import GenerateReportPdfButton from "@/components/reports/GenerateReportPdfButton";

import Switch from "@/components/ui/Switch";
import { useOutsideClick } from "@/components/shared/useOutsideClick";

import DeliverablesRailModule from "@/components/projects/DeliverablesRailModule";

import type { Task, TaskSection } from "@/lib/tasks/types";
import type { Project } from "@/lib/projects/types";
import type { ProjectDeliverable } from "@/lib/deliverables/types";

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
} from "@/lib/deliverables/actions";

type Option = { id: string; label: string };

type LatestCycle = {
  id: string;
  company_id: string;
  project_id: string;
  cycle_index: number;

  period_start: string | null;
  period_end: string | null;

  report?: { video_url?: string | null } | null;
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
  currentVideoUrl: string | null;

  // Deliverables
  deliverables: ProjectDeliverable[];

  // ✅ Deliverables Builder Groups (persisted)
  deliverableGroups: ProjectDeliverableGroup[];
};

type RailMode = "report" | "task" | "deliverables";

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

  latestCycle,
  currentVideoUrl,

  deliverables: initialDeliverables,
  deliverableGroups: initialDeliverableGroups,
}: Props) {
  // Tasks state
  const [openTasks, setOpenTasks] = React.useState<Task[]>(initialOpenTasks ?? []);
  const [closedTasks, setClosedTasks] = React.useState<Task[]>(initialClosedTasks ?? []);
  const [sections, setSections] = React.useState<TaskSection[]>(initialSections ?? []);

  React.useEffect(() => setOpenTasks(initialOpenTasks ?? []), [initialOpenTasks]);
  React.useEffect(() => setClosedTasks(initialClosedTasks ?? []), [initialClosedTasks]);
  React.useEffect(() => setSections(initialSections ?? []), [initialSections]);

  // Deliverables state
  const [deliverables, setDeliverables] = React.useState<ProjectDeliverable[]>(initialDeliverables ?? []);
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

  // Toggle: open vs closed tasks
  const [showClosedTasks, setShowClosedTasks] = React.useState(false);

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

  async function handleSaveInlineTask() {
    if (!draftTaskName.trim()) {
      setCreating(false);
      return;
    }

    const updatedDraft = {
      ...draftTask,
      name: draftTaskName.trim(),
      due_date: draftTaskDueDate ? toYmdFromDate(draftTaskDueDate) : null,
    };

    await handleCreateTask(updatedDraft);
    setDraftTaskName("");
    setDraftTaskDueDate(null);
  }

  function handleCancelInlineTask() {
    setCreating(false);
    setDraftTaskName("");
    setDraftTaskDueDate(null);
    setRailMode("report");
  }

  async function handleCreateTask(task: Task) {
    try {
      const created = await createTask({
        project_id: project.id,
        section_id: task.section_id ?? null,
        quantity: task.quantity ?? null,
        due_date: task.due_date ?? null,
        frequency: task.frequency ?? "none",
        task_type_id: task.task_type_id ?? null,
        task_type_custom: task.task_type_custom ?? null,
        name: task.name ?? null,
        description: task.description ?? null,
        owner_user_id: task.owner_user_id ?? null,
      });

      setOpenTasks((prev) => [created, ...prev]);
      setCreating(false);
      setSelectedTaskId(created.id);
      setRailMode("task");
    } catch (e) {
      console.error(e);
    }
  }

  async function onPatchTask(taskId: string, patch: Partial<Task>) {
    setOpenTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));
    setClosedTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));

    try {
      const saved = await patchTask(taskId, patch);
      setOpenTasks((prev) => prev.map((t) => (t.id === taskId ? saved : t)));
      setClosedTasks((prev) => prev.map((t) => (t.id === taskId ? saved : t)));
    } catch (e) {
      console.error(e);
    }
  }

  // Deliverables rail
  function openDeliverables() {
    setSelectedTaskId(null);
    setCreating(false);
    setCreatingSection(false);
    setRailMode("deliverables");
  }

  // Deliverables CRUD
  async function handleCreateDeliverable(input: { project_id: string; task_group_id?: string | null }) {
    const created = await createDeliverable(input);
    setDeliverables((prev) => [created, ...prev]);
    return created;
  }

  async function handlePatchDeliverable(deliverableId: string, patch: Partial<ProjectDeliverable>) {
    setDeliverables((prev) => prev.map((d) => (d.id === deliverableId ? { ...d, ...patch } : d)));

    const saved = await patchDeliverable(deliverableId, patch);

    setDeliverables((prev) => prev.map((d) => (d.id === deliverableId ? saved : d)));
    return saved;
  }

  async function handleDeleteDeliverable(deliverableId: string) {
    await deleteDeliverable(deliverableId);
    setDeliverables((prev) => prev.filter((d) => d.id !== deliverableId));
  }

  // ✅ Deliverable Groups CRUD (include/exclude existing task_groups)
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

    // update local group list
    setDeliverableGroups((prev) => prev.filter((g) => g.task_group_id !== input.task_group_id));

    // keep local deliverables consistent with server behavior
    if (input.deleteItems) {
      setDeliverables((prev) =>
        prev.filter((d) => d.task_group_id !== input.task_group_id)
      );
    } else {
      setDeliverables((prev) =>
        prev.map((d) =>
          d.task_group_id === input.task_group_id ? { ...d, task_group_id: null } : d
        )
      );
    }
  }

  // Section CRUD
  async function handleCreateSection() {
    const created = await createTaskSection({
      scope: "project",
      project_id: project.id,
      name: "New section",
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
    const taskCount = [...openTasks, ...closedTasks].filter((t) => t.section_id === section.id).length;

    setSectionToDelete({
      id: section.id,
      name: section.name ?? "Untitled section",
      taskCount,
    });
    setDeleteSectionModalOpen(true);
  }

  return (
    <div className="page-grid" data-entity="project">
      {/* MAIN */}
      <div className="page-main">
        <InlineProjectCardClient
          project={project}
          companyOptions={companyOptions}
          serviceCategoryOptions={serviceCategoryOptions}
          onOpenDeliverables={openDeliverables}
        />

        <div className="divider-2" role="separator" />

        <div data-entity="task" className="section-label">
          <span className="related-section-label__text">Tasks</span>
          <span className="divider"></span>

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

              <button type="button" className="new-task-btn" onClick={() => startCreatingTask(null)}>
                + task
              </button>
            </div>

            <button
              data-entity="base"
              type="button"
              className="template-btn"
              onClick={() => setTemplatesModalOpen(true)}
            >
              + template
            </button>

            <Switch
              value={showClosedTasks}
              onChange={setShowClosedTasks}
              leftLabel="Done"
              rightLabel="Due"
              ariaLabel="Toggle open/closed tasks"
            />
          </div>
        </div>

        <TasksList
          tasks={showClosedTasks ? closedTasks : openTasks}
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
          onSaveInlineTask={handleSaveInlineTask}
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

      {/* SIDE */}
      <aside className="page-side" id="tasks-rail" ref={railRef}>
        {railMode === "deliverables" ? (
          <DeliverablesRailModule
            projectId={project.id}
            deliverables={deliverables}
            deliverableGroups={deliverableGroups}
            taskGroupOptions={taskGroupOptions}
            taskTypeOptions={taskTypeOptions}
            cycle={
              latestCycle
                ? {
                    cycle_index: latestCycle.cycle_index,
                    period_start: latestCycle.period_start,
                    period_end: latestCycle.period_end,
                  }
                : null
            }
            onCreateDeliverable={handleCreateDeliverable}
            onPatchDeliverable={handlePatchDeliverable}
            onDeleteDeliverable={handleDeleteDeliverable}
            onCreateDeliverableGroup={handleCreateDeliverableGroup}
            onDeleteDeliverableGroup={handleDeleteDeliverableGroup}
            onClose={() => setRailMode("report")}
          />
        ) : creating ? (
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
          <div className="module-card" data-entity="base">
            <div className="module-card__top">
              <div className="module-card__title">Month {latestCycle.cycle_index}</div>
              <div className="module-card__kicker">Report Assets</div>
            </div>

            <div className="divider-1" role="separator" />

            <ReportPdfUpload cycleId={latestCycle.id} companyId={latestCycle.company_id} projectId={project.id} />

            <div className="divider-1" role="separator" />

            <ReportVideoUpload
              cycleId={latestCycle.id}
              projectId={project.id}
              companyId={latestCycle.company_id}
              currentVideoUrl={currentVideoUrl}
            />

            <div className="divider-1" role="separator" />

            <GenerateReportPdfButton cycleId={latestCycle.id} />
          </div>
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
