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

import type { Task, TaskSection } from "@/lib/tasks/types";
import type { Project } from "@/lib/projects/types";
import { 
  createTask, 
  patchTask, 
  createTaskSection, 
  patchTaskSection, 
  deleteTaskSection 
} from "@/lib/tasks/actions";
import { saveSectionTemplate } from "@/lib/tasks/templates/actions";

type Option = { id: string; label: string };

type LatestCycle = {
  id: string;
  company_id: string;
  project_id: string;
  cycle_index: number;
} | null;

type Props = {
  project: Project;
  companyOptions: Option[];
  serviceCategoryOptions: Option[];
  openTasks: Task[];
  closedTasks: Task[];
  sections: TaskSection[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  roleSlug?: string | null;
  latestCycle: LatestCycle;
  currentVideoUrl: string | null;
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
  roleSlug,
  latestCycle,
  currentVideoUrl,
}: Props) {
  // Task state
  const [openTasks, setOpenTasks] = React.useState(initialOpenTasks);
  const [closedTasks, setClosedTasks] = React.useState(initialClosedTasks);
  const [sections, setSections] = React.useState<TaskSection[]>(initialSections ?? []);

  // UI state
  const [showClosed, setShowClosed] = React.useState(false);
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);

  // Inline creation
  const [creatingSection, setCreatingSection] = React.useState(false);
  const [creatingTask, setCreatingTask] = React.useState(false);

  // Modals
  const [templatesModalOpen, setTemplatesModalOpen] = React.useState(false);
  const [deleteSectionModalOpen, setDeleteSectionModalOpen] = React.useState(false);
  const [sectionToDelete, setSectionToDelete] = React.useState<TaskSection | null>(null);

  // Draft task
  const [draftTask, setDraftTask] = React.useState<Task>(() => makeDraftTask(project.id));

  // Refs
  const railRef = React.useRef<HTMLElement | null>(null);

  // Combined tasks
  const allTasks = React.useMemo(
    () => [...openTasks, ...closedTasks],
    [openTasks, closedTasks]
  );

  const displayedTasks = showClosed ? closedTasks : openTasks;

  // Find selected task
  const selectedTask = React.useMemo(() => {
    if (!selectedTaskId) return null;
    return allTasks.find((t) => t.id === selectedTaskId) ?? null;
  }, [selectedTaskId, allTasks]);

  // Handle task updates
  const onPatchTask = React.useCallback(
    async (taskId: string, patch: Partial<Task>) => {
      // Optimistically update both lists
      const updateTask = (task: Task) =>
        task.id === taskId ? { ...task, ...patch } : task;

      setOpenTasks((prev) => prev.map(updateTask));
      setClosedTasks((prev) => prev.map(updateTask));

      try {
        await patchTask(taskId, patch, roleSlug);

        // If completion changed, move between lists
        if (patch.completed !== undefined) {
          if (patch.completed) {
            // Move to closed
            const task = openTasks.find((t) => t.id === taskId);
            if (task) {
              setOpenTasks((prev) => prev.filter((t) => t.id !== taskId));
              setClosedTasks((prev) => [{ ...task, ...patch }, ...prev]);
            }
          } else {
            // Move to open
            const task = closedTasks.find((t) => t.id === taskId);
            if (task) {
              setClosedTasks((prev) => prev.filter((t) => t.id !== taskId));
              setOpenTasks((prev) => [{ ...task, ...patch }, ...prev]);
            }
          }
        }
      } catch (error) {
        console.error("Failed to patch task:", error);
        // Revert on error
        setOpenTasks(initialOpenTasks);
        setClosedTasks(initialClosedTasks);
      }
    },
    [roleSlug, openTasks, closedTasks, initialOpenTasks, initialClosedTasks]
  );

  // Create task
  const handleCreateTask = React.useCallback(
    async (draft: Task) => {
      const typeLabelFromId = draft.task_type_id
        ? taskTypeOptions.find((o) => String(o.id) === String(draft.task_type_id))?.label ?? null
        : null;

      const derivedName =
        (draft.name ?? "").trim() ||
        (draft.task_type_custom ?? "").trim() ||
        (typeLabelFromId ?? "").trim() ||
        null;

      const created = await createTask({
        name: derivedName,
        project_id: project.id, // ✅ Always set to current project
        section_id: draft.section_id ?? null,
        quantity: draft.quantity ?? null,
        due_date: draft.due_date ?? null,
        frequency: draft.frequency ?? null,
        task_type_id: draft.task_type_id ?? null,
        task_type_custom: draft.task_type_custom ?? null,
        description: draft.description ?? null,
        owner_user_id: draft.owner_user_id ?? null,
        time_hour: draft.time_hour ?? "0",
        time_minute: draft.time_minute ?? "0",
      });

      setOpenTasks((prev) => [created, ...prev]);
      setSelectedTaskId(created.id);
      setCreating(false);
      setCreatingTask(false);
      return created;
    },
    [taskTypeOptions, project.id]
  );

  // Add task to section
  const handleAddTaskToSection = React.useCallback((sectionId: string | null) => {
    setDraftTask(makeDraftTask(project.id, sectionId));
    setCreating(true);
    setCreatingTask(false);
    setSelectedTaskId(null);
  }, [project.id]);

  // Duplicate section
  const handleDuplicateSection = React.useCallback(
    async (sectionId: string) => {
      try {
        const section = sections.find((s) => s.id === sectionId);
        if (!section) return;

        const newSection = await createTaskSection({
          name: `${section.name} (Copy)`,
          project_id: project.id, // ✅ Set to current project
          sort_order: section.sort_order + 1,
        });

        setSections((prev) => [...prev, newSection]);

        const sectionTasks = allTasks.filter((t) => t.section_id === sectionId);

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
            project_id: project.id, // ✅ Keep in same project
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

          setOpenTasks((prev) => [...prev, duplicated]);
        }
      } catch (e) {
        console.error("Failed to duplicate section", e);
        alert("Failed to duplicate section");
      }
    },
    [sections, allTasks, taskTypeOptions, project.id]
  );

  // Rename section
  const handleRenameSection = React.useCallback(
    async (sectionId: string) => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section) return;

      const newName = prompt("Rename section:", section.name ?? "");
      if (!newName || newName.trim() === "") return;

      try {
        const updated = await patchTaskSection(sectionId, { name: newName.trim() });
        setSections((prev) => prev.map((s) => (s.id === sectionId ? updated : s)));
      } catch (e) {
        console.error("Failed to rename section", e);
        alert("Failed to rename section");
      }
    },
    [sections]
  );

  // Save as template
  const handleSaveAsTemplate = React.useCallback(
    async (sectionId: string) => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section) return;

      const templateName = prompt("Name this template:", `${section.name} Template`);
      if (!templateName || templateName.trim() === "") return;

      try {
        await saveSectionTemplate({
          sectionId,
          templateName: templateName.trim(),
          tasks: allTasks,
          section,
        });

        alert("Template saved successfully!");
      } catch (e) {
        console.error("Failed to save template", e);
        alert("Failed to save template");
      }
    },
    [sections, allTasks]
  );

  // Delete section
  const handleDeleteSection = React.useCallback(
    async (sectionId: string) => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section) return;

      setSectionToDelete(section);
      setDeleteSectionModalOpen(true);
    },
    [sections]
  );

  const confirmDeleteSection = React.useCallback(
    async (deleteTasks: boolean) => {
      if (!sectionToDelete) return;

      try {
        await deleteTaskSection(sectionToDelete.id, deleteTasks);

        setSections((prev) => prev.filter((s) => s.id !== sectionToDelete.id));

        if (deleteTasks) {
          setOpenTasks((prev) => prev.filter((t) => t.section_id !== sectionToDelete.id));
          setClosedTasks((prev) => prev.filter((t) => t.section_id !== sectionToDelete.id));
        } else {
          const updateTask = (t: Task) =>
            t.section_id === sectionToDelete.id ? { ...t, section_id: null } : t;
          setOpenTasks((prev) => prev.map(updateTask));
          setClosedTasks((prev) => prev.map(updateTask));
        }

        setDeleteSectionModalOpen(false);
        setSectionToDelete(null);
      } catch (e) {
        console.error("Failed to delete section", e);
        alert("Failed to delete section");
      }
    },
    [sectionToDelete]
  );

  // Inline task creation
  const startCreatingTask = () => {
    setCreatingTask(true);
    setCreatingSection(false);
    setDraftTask(makeDraftTask(project.id));
    setCreating(true);
    setSelectedTaskId(null);
  };

  const saveInlineTask = async () => {
    await handleCreateTask(draftTask);
  };

  const cancelInlineTask = () => {
    setCreatingTask(false);
    setCreating(false);
    setDraftTask(makeDraftTask(project.id));
  };

  // Inline section creation
  const startCreatingSection = () => {
    setCreatingSection(true);
    setCreatingTask(false);
  };

  const handleTemplateLoaded = React.useCallback(() => {
    window.location.reload();
  }, []);

  // Outside click closes rail
  useOutsideClick(
    railRef,
    () => {
      setSelectedTaskId(null);
    },
    {
      enabled: !creating && !!selectedTaskId,
    }
  );

  return (
    <>
      <div className="page-grid" data-entity="project" data-id={project.id}>
        {/* LEFT: Project + Tasks */}
        <div className="page-main">
          <InlineProjectCardClient
            project={project}
            companyOptions={companyOptions}
            serviceCategoryOptions={serviceCategoryOptions}
          />

          {/* Task management toolbar */}
          <div>
          <div data-entity="task" className="section-label">
            <span className="related-section-label__text">Tasks</span>
            
                      <div className="tasks-header" data-entity="task">
            <div className="tasks-createBar">
              <div className="new-task-section-wrap">
                <button
                  type="button"
                  className="new-section-btn"
                  onClick={startCreatingSection}
                >
                  + section
                </button>

                <button type="button" className="new-task-btn" onClick={startCreatingTask}>
                  + task
                </button>
              </div>
<span className="divider" />
              <button
                data-entity="base"
                type="button"
                className="template-btn"
                onClick={() => setTemplatesModalOpen(true)}
              >
                + template
              </button>
            </div>
          </div>
            <Switch
              value={showClosed}
              onChange={setShowClosed}
              leftLabel="Open"
              rightLabel="Closed"
              ariaLabel="Tasks filter"
            />
          </div>

          {/* Tasks list */}
          <div data-entity="task">
            {displayedTasks.length ? (
              <TasksList
                tasks={displayedTasks}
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
                    due_date: date ? toYmdFromDate(date) : null,
                  }));
                }}
                onSaveInlineTask={saveInlineTask}
                onCancelInlineTask={cancelInlineTask}
                onCreateSection={async (name) => {
                  try {
                    const created = await createTaskSection({
                      name,
                      project_id: project.id, // ✅ Tie to current project
                    });
                    setSections((prev) => [created, ...prev]);
                    setCreatingSection(false);
                  } catch (e) {
                    console.error("createTaskSection failed", e);
                  }
                }}
                onCancelCreateSection={() => setCreatingSection(false)}
                railRef={railRef}
              />
            ) : (
              <div className="muted">No {showClosed ? "closed" : "open"} tasks.</div>
            )}
          </div>
        </div>
        </div>

        {/* RIGHT: Conditional rail */}
        <aside ref={railRef} className="page-side" id="project-rail">
          {creating ? (
            // Creating new task
            <div className="module-card" data-entity="task">
              <div className="module-card__top">
                <div className="module-card__title">New Task</div>
              </div>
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
            // Default: Report assets
            <div className="module-card" data-entity="base">
              <div className="module-card__top">
                <div className="module-card__title">Month {latestCycle.cycle_index}</div>
                <div className="module-card__kicker">Report Assets</div>
              </div>
              <div className="module-card__body">
                <div style={{ marginTop: 20 }}>
                  <GenerateReportPdfButton cycleId={latestCycle.id} />
                </div>

                <div style={{ marginTop: 20 }}>
                  <ReportPdfUpload
                    companyId={latestCycle.company_id}
                    projectId={latestCycle.project_id}
                    cycleId={latestCycle.id}
                  />
                </div>

                <div className="module-card__body">
                  <ReportVideoUpload
                    companyId={latestCycle.company_id}
                    projectId={latestCycle.project_id}
                    cycleId={latestCycle.id}
                    currentVideoUrl={currentVideoUrl}
                  />
                </div>
              </div>
            </div>
          ) : (
            // Fallback
            <div className="module-card" data-entity="base">
              <div className="module-card__body">
                <p className="muted">No billing cycles found for this project.</p>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Modals */}
      <TemplatesModal
        isOpen={templatesModalOpen}
        onClose={() => setTemplatesModalOpen(false)}
        onTemplateLoaded={handleTemplateLoaded}
      />

      <DeleteSectionModal
        isOpen={deleteSectionModalOpen}
        sectionName={sectionToDelete?.name ?? ""}
        taskCount={allTasks.filter((t) => t.section_id === sectionToDelete?.id).length}
        onConfirm={confirmDeleteSection}
        onCancel={() => {
          setDeleteSectionModalOpen(false);
          setSectionToDelete(null);
        }}
      />
    </>
  );
}