// components/projects/ProjectPageClient.tsx
"use client";

import * as React from "react";

import InlineProjectCardClient from "@/components/projects/InlineProjectCardClient";
import ProjectTasksClient from "@/components/projects/ProjectTasksClient";
import TaskDetailsModule from "@/components/tasks/TaskDetailsModule";
import CycleReportingModule from "@/components/projects/CycleReportingModule";
import CompanyCard from "@/components/companies/CompanyCard";

import { useOutsideClick } from "@/components/shared/useOutsideClick";

import type { Task, TaskSection } from "@/lib/tasks/types";
import type { Project } from "@/lib/projects/types";
import type { ProjectDeliverable } from "@/lib/deliverables/types";
import type { CompletedTaskLinksGroup } from "@/lib/tasks/work-completed/queries";
import type { CycleAssignedTaskLinkRow } from "@/lib/tasks/deliverables/cycle-links/queries";

import { patchTask, createTask } from "@/lib/tasks/actions";
import {
  createDeliverable,
  patchDeliverable,
  deleteDeliverable,
  createDeliverableGroup,
  deleteDeliverableGroup,
  reorderDeliverableGroups,
} from "@/lib/deliverables/actions";


type Option = { id: string; label: string };

type ProjectDeliverableGroup = {
  id: string;
  project_id: string;
  task_group_id: string;
  sort_index: number;
  created_at: string;
};

type LatestCycle = {
  id: string;
  company_id: string;
  project_id: string;
  cycle_index: number;
  period_start: string | null;
  period_end: string | null;
  report?: {
    video_url?: string | null;
    pdf_file?: { id: string; bucket: string; path: string } | null;
  } | null;
};

type Company = {
  id: string;
  name: string;
  [key: string]: any;
};

type Props = {
  project: Project;
  company: Company | null;
  companyOptions: Option[];
  serviceCategoryOptions: Option[];

  openTasks: Task[];
  closedTasks: Task[];
  sections: TaskSection[];

  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  taskGroupOptions: Option[];

  deliverables: ProjectDeliverable[];
  deliverableGroups: ProjectDeliverableGroup[];

  latestCycle: LatestCycle | null;
  currentVideoUrl?: string | null;

  completedTaskLinks: CompletedTaskLinksGroup[];
  assignedTaskLinks: CycleAssignedTaskLinkRow[];

  roleSlug?: string | null;
};

type TabId = "overview" | "tasks" | "company" | "reports";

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

function parseYmdToDate(ymd: unknown): Date | null {
  if (!ymd) return null;
  const s = String(ymd).slice(0, 10);
  const [y, m, d] = s.split("-").map((x) => Number(x));
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export default function ProjectPageClient({
  project,
  company,
  companyOptions,
  serviceCategoryOptions,
  openTasks: initialOpenTasks,
  closedTasks: initialClosedTasks,
  sections: initialSections,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  taskGroupOptions,
  deliverables: initialDeliverables,
  deliverableGroups: initialDeliverableGroups,
  latestCycle,
  currentVideoUrl,
  completedTaskLinks,
  assignedTaskLinks,
  roleSlug,
}: Props) {
  // Active tab
  const [activeTab, setActiveTab] = React.useState<TabId>("overview");

  // Task state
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
  const [deliverableGroups, setDeliverableGroups] = React.useState<ProjectDeliverableGroup[]>(
    initialDeliverableGroups ?? []
  );

  React.useEffect(() => setDeliverables(initialDeliverables ?? []), [initialDeliverables]);
  React.useEffect(
    () => setDeliverableGroups(initialDeliverableGroups ?? []),
    [initialDeliverableGroups]
  );

  // Rail state
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null);
  const [isCreatingTask, setIsCreatingTask] = React.useState(false);
  const [draftTask, setDraftTask] = React.useState<Task>(() => makeDraftTask(project.id, null));

  const railRef = React.useRef<HTMLElement | null>(null);
  const tabListRef = React.useRef<HTMLDivElement>(null);
  const tabRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const [indicatorStyle, setIndicatorStyle] = React.useState<React.CSSProperties>({});

  // Update indicator position when active tab changes
  React.useEffect(() => {
    const activeButton = tabRefs.current.get(activeTab);
    const tabList = tabListRef.current;

    if (activeButton && tabList) {
      const listRect = tabList.getBoundingClientRect();
      const buttonRect = activeButton.getBoundingClientRect();

      setIndicatorStyle({
        left: buttonRect.left - listRect.left,
        width: buttonRect.width,
        height: 2,
        bottom: 0,
      });
    }
  }, [activeTab]);

  // Selected task lookup
  const selectedTask = React.useMemo(() => {
    if (!selectedTaskId) return null;
    return (
      openTasks.find((t) => t.id === selectedTaskId) ??
      closedTasks.find((t) => t.id === selectedTaskId) ??
      null
    );
  }, [selectedTaskId, openTasks, closedTasks]);

  // Outside click: deselect task
  useOutsideClick(
    railRef,
    () => {
      if (selectedTaskId) {
        setSelectedTaskId(null);
      }
    },
    {
      enabled: !isCreatingTask && !!selectedTaskId && activeTab === "tasks",
    }
  );

  // Task handlers
  function handleSelectTask(taskId: string | null) {
    setSelectedTaskId(taskId);
    setIsCreatingTask(false);
  }

  async function handlePatchTask(taskId: string, patch: Partial<Task>) {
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

  async function handleCreateTask(draft: Task) {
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
    setSelectedTaskId(created.id);
    setIsCreatingTask(false);
    return created;
  }

  function handleCancelCreateTask() {
    setIsCreatingTask(false);
    setDraftTask(makeDraftTask(project.id, null));
  }

  function handleStartCreatingTask(sectionId: string | null) {
    setDraftTask(makeDraftTask(project.id, sectionId));
    setIsCreatingTask(true);
    setSelectedTaskId(null);
  }

  // Inline task save handler
  async function handleSaveInlineTask() {
    await handleCreateTask(draftTask);
  }

  // Inline task cancel handler  
  function handleCancelInlineTask() {
    setIsCreatingTask(false);
    setDraftTask(makeDraftTask(project.id, null));
  }

  // Deliverable handlers
  async function handleCreateDeliverable(input: {
    project_id: string;
    task_group_id?: string | null;
  }) {
    const created = await createDeliverable(input);
    setDeliverables((prev) => [...prev, created]);
    return created;
  }

  async function handlePatchDeliverable(
    deliverableId: string,
    patch: Partial<ProjectDeliverable>
  ) {
    setDeliverables((prev) =>
      prev.map((d) => (d.id === deliverableId ? { ...d, ...patch } : d))
    );
    const saved = await patchDeliverable(deliverableId, patch);
    setDeliverables((prev) => prev.map((d) => (d.id === deliverableId ? saved : d)));
    return saved;
  }

  async function handleDeleteDeliverable(deliverableId: string) {
    await deleteDeliverable(deliverableId);
    setDeliverables((prev) => prev.filter((d) => d.id !== deliverableId));
  }

  async function handleCreateDeliverableGroup(input: {
    project_id: string;
    task_group_id: string;
  }) {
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
    setDeliverableGroups((prev) =>
      prev.filter((g) => g.task_group_id !== input.task_group_id)
    );

    if (input.deleteItems) {
      setDeliverables((prev) =>
        prev.filter((d) => d.task_group_id !== input.task_group_id)
      );
    }
  }

  async function handleReorderDeliverableGroups(input: {
    project_id: string;
    ordered_group_ids: string[];
  }) {
    await reorderDeliverableGroups(input);
  }

  const currentPdfUrl = React.useMemo(() => {
    if (!latestCycle?.report?.pdf_file) return null;
    return null;
  }, [latestCycle]);

  // Tab definitions
  const tabs: { id: TabId; label: string; badge?: number; entity: string }[] = [
    { id: "overview", label: "Overview", entity: "project" },
    { id: "tasks", label: "Tasks", badge: openTasks.length || undefined, entity: "task" },
    { id: "company", label: "Company", badge: company ? 1 : undefined, entity: "company" },
    { id: "reports", label: "Reports", entity: "report" },
  ];

  // Render main content based on active tab
  function renderTabContent() {
    switch (activeTab) {
      case "overview":
        return (
          <InlineProjectCardClient
            project={project}
            companyOptions={companyOptions}
            serviceCategoryOptions={serviceCategoryOptions}
          />
        );

      case "tasks":
        return (
          <ProjectTasksClient
            projectId={project.id}
            openTasks={openTasks}
            closedTasks={closedTasks}
            sections={sections}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
            roleSlug={roleSlug}
            selectedTaskId={selectedTaskId}
            onSelectTask={handleSelectTask}
            onCreatingChange={setIsCreatingTask}
            onStartCreatingTask={handleStartCreatingTask}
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
            onSaveInlineTask={handleSaveInlineTask}
            onCancelInlineTask={handleCancelInlineTask}
            railRef={railRef}
          />
        );

      case "company":
        return (
          <section data-entity="company">
            <div className="section-label">
              <span className="related-section-label__text">Company</span>
              <span className="divider" />
            </div>
            {company ? (
              <div className="card-grid">
                <CompanyCard company={company} />
              </div>
            ) : (
              <div className="muted">No company linked to this project.</div>
            )}
          </section>
        );

      case "reports":
        return (
          <section data-entity="report">
            <div className="section-label">
              <span className="related-section-label__text">Reports</span>
              <span className="divider" />
            </div>
            <div className="muted">
              Reports content coming soon. See the sidebar for current reporting tools.
            </div>
          </section>
        );

      default:
        return null;
    }
  }

  // Render rail content
  function renderRail() {
    // Tasks tab: task creation mode
    if (isCreatingTask && activeTab === "tasks") {
      return (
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
            onCreate={() => {
  void handleCreateTask(draftTask);
}}

            onCancelCreate={handleCancelCreateTask}
          />
        </div>
      );
    }

    // Tasks tab: selected task
    if (selectedTask && activeTab === "tasks") {
      return (
        <TaskDetailsModule
          key={selectedTask.id}
          task={selectedTask}
          sections={sections}
          projectOptions={projectOptions}
          ownerOptions={ownerOptions}
          taskTypeOptions={taskTypeOptions}
          roleSlug={roleSlug}
          onPatchTask={handlePatchTask}
          mode="edit"
        />
      );
    }

    // Reports tab: Cycle reporting module
    if (activeTab === "reports") {
      if (latestCycle) {
        return (
          <CycleReportingModule
            key={latestCycle.id}
            projectId={project.id}
            companyId={latestCycle.company_id}
            deliverables={deliverables}
            deliverableGroups={deliverableGroups}
            taskGroupOptions={taskGroupOptions}
            taskTypeOptions={taskTypeOptions}
            cycle={{
              id: latestCycle.id,
              cycle_index: latestCycle.cycle_index,
              period_start: latestCycle.period_start,
              period_end: latestCycle.period_end,
            }}
            completedTaskLinks={completedTaskLinks}
            assignedTaskLinks={assignedTaskLinks}
            onCreateDeliverable={handleCreateDeliverable}
            onPatchDeliverable={handlePatchDeliverable}
            onDeleteDeliverable={handleDeleteDeliverable}
            onCreateDeliverableGroup={handleCreateDeliverableGroup}
            onDeleteDeliverableGroup={handleDeleteDeliverableGroup}
            onReorderDeliverableGroups={handleReorderDeliverableGroups}
            currentPdfUrl={currentPdfUrl}
            currentVideoUrl={currentVideoUrl}
          />
        );
      }
      return <div className="muted">No cycle found.</div>;
    }

    // Other tabs: empty rail
    return null;
  }

  return (
    <div className="page-grid" data-entity="project" data-id={project.id}>
      <div className="page-main">
        <div className="ept-container" data-position="top" data-variant="underline" data-size="md">
          {/* Tab List */}
          <div ref={tabListRef} role="tablist" aria-orientation="horizontal" className="ept-tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                ref={(el) => {
                  if (el) tabRefs.current.set(tab.id, el);
                }}
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={activeTab === tab.id}
                className="ept-tab"
                data-active={activeTab === tab.id || undefined}
                data-entity={tab.entity}
                data-tab-id={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  // Clear task selection when switching away from tasks
                  if (tab.id !== "tasks") {
                    setSelectedTaskId(null);
                    setIsCreatingTask(false);
                  }
                }}
              >
                <span className="ept-tab-label">{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="ept-tab-badge">{tab.badge > 99 ? "99+" : tab.badge}</span>
                )}
              </button>
            ))}
            <span 
              className="ept-indicator" 
              style={indicatorStyle} 
              data-entity={tabs.find(t => t.id === activeTab)?.entity}
              aria-hidden="true" 
            />
          </div>

          {/* Tab Panel */}
          <div className="ept-panels">
            <div className="ept-panel" data-active role="tabpanel">
              {renderTabContent()}
            </div>
          </div>
        </div>
      </div>

      {/* Rail */}
      <aside className="page-side" id="project-rail" ref={railRef}>
        {renderRail()}
      </aside>
    </div>
  );
}