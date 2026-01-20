// components/projects/CycleReportingModule.tsx
"use client";

import * as React from "react";
import type {
  ProjectDeliverable,
  ProjectDeliverableGroup,
} from "@/lib/deliverables/types";
import DeliverableDetailsModule from "@/components/projects/DeliverableDetailsModule";
import Icon from "@/components/ui/icons";
import ComboBox from "@/components/ui/ComboBox";
import GenerateReportPdfButton from "@/components/reports/GenerateReportPdfButton";
import ReportPdfUpload from "@/components/reports/ReportPdfUpload";
import ReportVideoUpload from "@/components/reports/ReportVideoUpload";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  useDroppable,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import type { CompletedTaskLinksGroup } from "@/lib/tasks/work-completed/queries";
import type { CycleAssignedTaskLinkRow } from "@/lib/tasks/deliverables/cycle-links/queries";
import {
  assignTaskLinksToDeliverable,
  reorderDeliverableAssignedTasks,
  unassignTaskLinks,
} from "@/lib/tasks/deliverables/cycle-links/actions";

type Option = { id: string; label: string; groupId?: string | null };

type CycleMeta = {
  id: string; // ✅ project_cycles.id (uuid)
  cycle_index: number;
  period_start: string | null;
  period_end: string | null;
};

type Props = {
  projectId: string;
  companyId: string;

  deliverables: ProjectDeliverable[];

  /** ✅ which groups are INCLUDED for this project's report scope */
  deliverableGroups: ProjectDeliverableGroup[];

  /** ✅ all existing task groups (global taxonomy) for the "+ Add group" picker */
  taskGroupOptions: { id: string; label: string }[];

  /** ✅ task_types options (label must be task_types.name) */
  taskTypeOptions: Option[];

  cycle?: CycleMeta | null;

  // ✅ completed tasks w/ links in this cycle
  completedTaskLinks: CompletedTaskLinksGroup[];

  // ✅ existing assignments for this cycle
  assignedTaskLinks: CycleAssignedTaskLinkRow[];

  onCreateDeliverable: (input: {
    project_id: string;
    task_group_id?: string | null;
  }) => Promise<ProjectDeliverable>;
  onPatchDeliverable: (
    deliverableId: string,
    patch: Partial<ProjectDeliverable>
  ) => Promise<ProjectDeliverable>;
  onDeleteDeliverable: (deliverableId: string) => Promise<void>;

  onCreateDeliverableGroup: (input: {
    project_id: string;
    task_group_id: string;
  }) => Promise<ProjectDeliverableGroup>;
  onDeleteDeliverableGroup: (input: {
    project_id: string;
    task_group_id: string;
    deleteItems?: boolean;
  }) => Promise<void>;
  onReorderDeliverableGroups: (input: {
    project_id: string;
    ordered_group_ids: string[];
  }) => Promise<void>;

  // Current report data
  currentPdfUrl?: string | null;
  currentVideoUrl?: string | null;
};

function fmtRange(start?: string | null, end?: string | null) {
  if (!start && !end) return "—";
  const a = start ? new Date(start) : null;
  const b = end ? new Date(end) : null;

  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  if (a && b) return `${fmt(a)} — ${fmt(b)}`;
  if (a) return `${fmt(a)} — …`;
  if (b) return `… — ${fmt(b)}`;
  return "—";
}

function resolveTaskTypeLabel(
  d: ProjectDeliverable,
  taskTypeOptions: { id: string; label: string }[]
) {
  const anyD = d as any;

  const fromJoinedColumn =
    typeof anyD?.task_type_name === "string" ? anyD.task_type_name.trim() : "";

  const joined = anyD?.task_type;
  const fromJoinedObject =
    joined && Array.isArray(joined)
      ? String(joined[0]?.name ?? "").trim()
      : typeof joined?.name === "string"
      ? joined.name.trim()
      : "";

  const fromOptions = d.task_type_id
    ? taskTypeOptions.find((o) => String(o.id) === String(d.task_type_id))
        ?.label ?? ""
    : "";

  const fromCustom = (d.task_type_custom ?? "").trim();

  return fromJoinedColumn || fromJoinedObject || fromOptions || fromCustom || "Task";
}

function labelForDeliverable(
  d: ProjectDeliverable,
  taskTypeOptions: { id: string; label: string }[]
) {
  const qty = d.quantity != null ? String(d.quantity) : "";
  const freq =
    (d.frequency ?? "").trim() && d.frequency !== "none" ? ` • ${d.frequency}` : "";
  const type = resolveTaskTypeLabel(d, taskTypeOptions);
  return `${qty ? `${qty}× ` : ""}${type}${freq}`;
}

/** ===== Drag IDs ===== */
const dragId = {
  task: (taskId: string) => `task:${taskId}`,
  deliverable: (deliverableId: string) => `deliverable:${deliverableId}`,
  assigned: (deliverableId: string, taskId: string) =>
    `assigned:${deliverableId}:${taskId}`,
};

function parseAssignedId(id: string): { deliverableId: string; taskId: string } | null {
  if (!id.startsWith("assigned:")) return null;
  const parts = id.split(":");
  if (parts.length !== 3) return null;
  return { deliverableId: parts[1], taskId: parts[2] };
}

/** Droppable wrapper for deliverable rows */
function DeliverableDropZone({
  deliverableId,
  children,
}: {
  deliverableId: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: dragId.deliverable(deliverableId),
  });

  return (
    <div
      ref={setNodeRef}
      className={`deliverable-dropzone ${isOver ? "is-over" : ""}`}
      style={{ minWidth: 0 }}
    >
      {children}
    </div>
  );
}

function DraggableTaskGroupCard({ group }: { group: CompletedTaskLinksGroup }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: dragId.task(group.task_id) });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="task-links-group">
      <button
        type="button"
        className="icon-btn drag-handle"
        {...attributes}
        {...listeners}
        aria-label="Drag task link group"
      >
        <Icon name="drag" />
      </button>

      <div className="field-horz-2">
        <div className="h5">
          {group.task_name || "Task"}
        </div>
        <div className="muted">
          {group.links.length} links
          {group.date_completed ? ` • ${group.date_completed}` : ""}
        </div>
      </div>
    </div>
  );
}

function SortableAssignedCard({
  deliverableId,
  group,
  onUnassign,
  disabled,
}: {
  deliverableId: string;
  group: CompletedTaskLinksGroup;
  onUnassign: (taskId: string) => void;
  disabled: boolean;
}) {
  const id = dragId.assigned(deliverableId, group.task_id);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="del-nested__card">
      <div className="del-nested__card__head">
        <button
          type="button"
          className="icon-btn drag-handle"
          {...attributes}
          {...listeners}
          disabled={disabled}
          aria-label="Reorder"
        >
          <Icon name="drag" />
        </button>

        <div className="muted" style={{ minWidth: 0, flex: "1 1 0" }}>
          <span style={{ fontWeight: 600 }}>{group.task_name || "Task"}</span>{" "}
          <span>({group.links.length})</span>
        </div>

        <button
          type="button"
          className="icon-btn danger"
          onClick={() => onUnassign(group.task_id)}
          disabled={disabled}
          aria-label="Unassign"
        >
          <Icon name="delete" />
        </button>
      </div>

      <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
        {group.links.map((u) => (
          <a key={u} className="work-link" href={u} target="_blank" rel="noreferrer">
            {u}
          </a>
        ))}
      </div>
    </div>
  );
}

// Sortable Group Component
type SortableGroupProps = {
  group: ProjectDeliverableGroup;
  groupLabel: string;
  deliverables: ProjectDeliverable[];
  selectedId: string | null;
  creating: boolean;
  draft: ProjectDeliverable | null;
  taskGroupOptions: { id: string; label: string }[];
  taskTypeOptions: Option[];

  assignedMap: Record<string, string[]>;
  completedByTaskId: Record<string, CompletedTaskLinksGroup>;
  cycleId: string | null;
  disabled: boolean;

  onRemoveGroup: (taskGroupId: string) => void;
  onDeleteDeliverable: (deliverableId: string) => Promise<void>;
  onSelectDeliverable: (id: string) => void;
  onPatchDeliverable: (
    id: string,
    patch: Partial<ProjectDeliverable>
  ) => Promise<ProjectDeliverable>;
  onCancelCreate: () => void;
  onCommitCreate: () => Promise<void>;
  onSetDraft: (updater: (prev: ProjectDeliverable | null) => ProjectDeliverable | null) => void;
  onStartCreate: (groupId: string) => void;

  onUnassignFromDeliverable: (taskId: string) => void;
};

function SortableGroup({
  group,
  groupLabel,
  deliverables,
  selectedId,
  creating,
  draft,
  taskGroupOptions,
  taskTypeOptions,

  assignedMap,
  completedByTaskId,
  cycleId,
  disabled,

  onRemoveGroup,
  onDeleteDeliverable,
  onSelectDeliverable,
  onPatchDeliverable,
  onCancelCreate,
  onCommitCreate,
  onSetDraft,
  onStartCreate,
  onUnassignFromDeliverable,
}: SortableGroupProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: group.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const groupId = group.task_group_id;
  const isDraftHere =
    creating && draft && String(draft.task_group_id ?? "") === String(groupId);

  return (
    <div ref={setNodeRef} style={style} className="del-group">
      <div className="del-group-head">
        <div className="del-group-head__drag__title__wrap">
          <button
            type="button"
            className="icon-btn drag-handle"
            {...attributes}
            {...listeners}
            aria-label="Drag to reorder"
            style={{ cursor: isDragging ? "grabbing" : "grab" }}
          >
            <Icon name="drag" />
          </button>

          <div className="h4">{groupLabel}</div>
        </div>

        <button
          className="icon-btn danger"
          type="button"
          onClick={() => onRemoveGroup(groupId)}
          aria-label="Remove group"
        >
          <Icon name="delete" />
        </button>
      </div>

      <div className="del-group-body">
        <div className="del-group-body__list">
          {deliverables.map((d) => {
            const active = d.id === selectedId;
            const assignedTaskIds = assignedMap[d.id] ?? [];

            return (
              <DeliverableDropZone key={d.id} deliverableId={d.id}>
                <div className="del-group-body__list__item">
                  <button
                    className="icon-btn danger"
                    type="button"
                    aria-label="Delete deliverable"
                    onClick={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      await onDeleteDeliverable(d.id);
                    }}
                  >
                    <Icon name="delete" />
                  </button>

                  <button
                    type="button"
                    className={`row-item ${active ? "is-active" : ""}`}
                    onClick={() => onSelectDeliverable(d.id)}
                  >
                    {labelForDeliverable(d, taskTypeOptions)}
                  </button>
                </div>

                {/* nested assigned task link groups */}
                {cycleId && assignedTaskIds.length > 0 && (
                  <div className="del-nested">
                    <SortableContext
                      items={assignedTaskIds.map((tid) => dragId.assigned(d.id, tid))}
                      strategy={verticalListSortingStrategy}
                    >
                      {assignedTaskIds.map((taskId) => {
                        const g = completedByTaskId[taskId];
                        if (!g) return null;
                        return (
                          <SortableAssignedCard
                            key={taskId}
                            deliverableId={d.id}
                            group={g}
                            onUnassign={onUnassignFromDeliverable}
                            disabled={disabled}
                          />
                        );
                      })}
                    </SortableContext>
                  </div>
                )}
              </DeliverableDropZone>
            );
          })}

          {isDraftHere && (
            <DeliverableDetailsModule
              deliverable={draft!}
              taskGroupOptions={taskGroupOptions}
              taskTypeOptions={taskTypeOptions}
              mode="create"
              onPatchDeliverable={(_, patch) => {
                onSetDraft((prev) => (prev ? ({ ...prev, ...patch } as ProjectDeliverable) : prev));
              }}
              onCreate={onCommitCreate}
              onCancelCreate={onCancelCreate}
            />
          )}
        </div>

        <button
          className="del-group-body__btn icon-btn"
          type="button"
          onClick={() => onStartCreate(groupId)}
          aria-label="Add deliverable"
        >
          <Icon name="plus" />
        </button>
      </div>
    </div>
  );
}

export default function CycleReportingModule({
  projectId,
  companyId,
  deliverables,
  deliverableGroups,
  taskGroupOptions,
  taskTypeOptions,
  cycle = null,

  completedTaskLinks,
  assignedTaskLinks,

  onCreateDeliverable,
  onPatchDeliverable,
  onDeleteDeliverable,
  onCreateDeliverableGroup,
  onDeleteDeliverableGroup,
  onReorderDeliverableGroups,
  currentPdfUrl,
  currentVideoUrl,
}: Props) {
  const [selectedId, setSelectedId] = React.useState<string | null>(deliverables[0]?.id ?? null);
  const [creating, setCreating] = React.useState(false);
  const [draft, setDraft] = React.useState<ProjectDeliverable | null>(null);

  const [addingGroup, setAddingGroup] = React.useState(false);
  const [groupPickId, setGroupPickId] = React.useState<string>("");

  // prevent SSR/hydration dnd-kit attribute mismatch
  const [isDragEnabled, setIsDragEnabled] = React.useState(false);
  React.useEffect(() => setIsDragEnabled(true), []);

  const [localGroups, setLocalGroups] = React.useState<ProjectDeliverableGroup[]>(deliverableGroups);
  React.useEffect(() => setLocalGroups(deliverableGroups), [deliverableGroups]);

  React.useEffect(() => {
    if (!deliverables.length) {
      setSelectedId(null);
      return;
    }
    setSelectedId((prev) =>
      prev && deliverables.some((d) => d.id === prev) ? prev : deliverables[0].id
    );
  }, [deliverables]);

  const byGroup = React.useMemo(() => {
    const map: Record<string, ProjectDeliverable[]> = {};
    for (const d of deliverables) {
      const key = d.task_group_id ?? "ungrouped";
      (map[key] ??= []).push(d);
    }
    return map;
  }, [deliverables]);

  const includedGroupIds = React.useMemo(() => new Set(localGroups.map((g) => g.task_group_id)), [localGroups]);

  const availableGroupsToAdd = React.useMemo(() => {
    return (taskGroupOptions ?? []).filter((g) => !includedGroupIds.has(g.id));
  }, [taskGroupOptions, includedGroupIds]);

  const sortedIncludedGroups = React.useMemo(() => {
    const groups = [...localGroups];
    groups.sort((a, b) => {
      const aIndex = a.sort_index ?? 999;
      const bIndex = b.sort_index ?? 999;
      if (aIndex !== bIndex) return aIndex - bIndex;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });
    return groups;
  }, [localGroups]);

  const groupOptionsForPicker = React.useMemo(
    () => availableGroupsToAdd.map((g) => ({ value: g.id, label: g.label })),
    [availableGroupsToAdd]
  );

  function groupLabel(taskGroupId: string) {
    return taskGroupOptions.find((g) => g.id === taskGroupId)?.label ?? "Group";
  }

  async function startCreate(taskGroupId?: string | null) {
    setCreating(true);
    setSelectedId(null);
    setDraft({
      id: "draft",
      project_id: projectId,
      task_group_id: taskGroupId ?? taskGroupOptions[0]?.id ?? null,
      task_type_id: null,
      task_type_custom: null,
      quantity: null,
      frequency: "none",
      sort_index: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  async function commitCreate() {
    if (!draft) return;

    const created = await onCreateDeliverable({
      project_id: projectId,
      task_group_id: draft.task_group_id,
    });

    const saved = await onPatchDeliverable(created.id, {
      task_group_id: draft.task_group_id,
      quantity: draft.quantity,
      task_type_id: draft.task_type_id,
      task_type_custom: draft.task_type_custom,
      frequency: draft.frequency,
    });

    setCreating(false);
    setDraft(null);
    setSelectedId(saved.id);
  }

  async function commitAddGroup() {
    const id = String(groupPickId || "").trim();
    if (!id) return;

    await onCreateDeliverableGroup({ project_id: projectId, task_group_id: id });

    setAddingGroup(false);
    setGroupPickId("");
  }

  async function removeGroup(taskGroupId: string) {
    await onDeleteDeliverableGroup({
      project_id: projectId,
      task_group_id: taskGroupId,
      deleteItems: false,
    });
  }

  async function handleDeleteDeliverable(deliverableId: string) {
    await onDeleteDeliverable(deliverableId);
    setSelectedId((prev) => (prev === deliverableId ? null : prev));
    setCreating(false);
    setDraft(null);
  }

  /** ===== cycle nesting state (local, derived from assignedTaskLinks) ===== */
  const cycleId = cycle?.id ?? null;

  const completedByTaskId = React.useMemo(() => {
    const map: Record<string, CompletedTaskLinksGroup> = {};
    for (const g of completedTaskLinks ?? []) map[g.task_id] = g;
    return map;
  }, [completedTaskLinks]);

  const [assignedMap, setAssignedMap] = React.useState<Record<string, string[]>>({});
  const assignedMapRef = React.useRef<Record<string, string[]>>({});

  React.useEffect(() => {
    assignedMapRef.current = assignedMap;
  }, [assignedMap]);

  React.useEffect(() => {
    const next: Record<string, string[]> = {};
    for (const r of assignedTaskLinks ?? []) {
      (next[r.deliverable_id] ??= []).push(r.task_id);
    }
    setAssignedMap(next);
  }, [assignedTaskLinks]);

  const assignedTaskIdSet = React.useMemo(() => {
    const s = new Set<string>();
    for (const ids of Object.values(assignedMap)) for (const tid of ids) s.add(tid);
    return s;
  }, [assignedMap]);

  const unassignedGroups = React.useMemo(() => {
    return (completedTaskLinks ?? []).filter((g) => !assignedTaskIdSet.has(g.task_id));
  }, [completedTaskLinks, assignedTaskIdSet]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  async function persistOrder(deliverableId: string, orderedTaskIds: string[]) {
    if (!cycleId) return;
    await reorderDeliverableAssignedTasks({
      projectId,
      cycleId,
      deliverableId,
      orderedTaskIds,
    });
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    // ===== 1) deliverable GROUP reorder (project_deliverable_groups) =====
    if (
      !activeId.startsWith("task:") &&
      !activeId.startsWith("assigned:") &&
      !overId.startsWith("task:") &&
      !overId.startsWith("assigned:") &&
      !overId.startsWith("deliverable:")
    ) {
      if (active.id === over.id) return;

      const oldIndex = sortedIncludedGroups.findIndex((g) => g.id === active.id);
      const newIndex = sortedIncludedGroups.findIndex((g) => g.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(sortedIncludedGroups, oldIndex, newIndex);
      const withUpdatedIndices = reordered.map((group, index) => ({
        ...group,
        sort_index: index,
      }));
      setLocalGroups(withUpdatedIndices);

      try {
        await onReorderDeliverableGroups({
          project_id: projectId,
          ordered_group_ids: reordered.map((g) => g.id),
        });
      } catch (error) {
        console.error("Failed to reorder groups:", error);
        setLocalGroups(deliverableGroups);
      }
      return;
    }

    // ===== 2) cycle nesting logic =====
    if (!cycleId) return;

    const isActiveTask = activeId.startsWith("task:");
    const isActiveAssigned = activeId.startsWith("assigned:");

    const overDeliverable = overId.startsWith("deliverable:")
      ? overId.replace("deliverable:", "")
      : null;

    const overAssigned = parseAssignedId(overId);

    // A) UNASSIGNED task group -> deliverable (or onto an assigned card)
    if (isActiveTask && (overDeliverable || overAssigned)) {
      const taskId = activeId.replace("task:", "");
      const targetDeliverableId = overDeliverable ?? overAssigned!.deliverableId;

      const prev = assignedMapRef.current;
      const cur = prev[targetDeliverableId] ? [...prev[targetDeliverableId]] : [];
      if (cur.includes(taskId)) return;

      if (overAssigned && overAssigned.deliverableId === targetDeliverableId) {
        const idx = cur.indexOf(overAssigned.taskId);
        if (idx >= 0) cur.splice(idx, 0, taskId);
        else cur.push(taskId);
      } else {
        cur.push(taskId);
      }

      const nextMap = { ...prev, [targetDeliverableId]: cur };
      setAssignedMap(nextMap);

      try {
        await assignTaskLinksToDeliverable({
          projectId,
          cycleId,
          deliverableId: targetDeliverableId,
          taskId,
        });

        await persistOrder(targetDeliverableId, cur);
      } catch (e) {
        console.error(e);
      }
      return;
    }

    // B) assigned -> assigned (reorder within deliverable or move across)
    if (isActiveAssigned && overAssigned) {
      const from = parseAssignedId(activeId);
      if (!from) return;

      const fromDeliverableId = from.deliverableId;
      const toDeliverableId = overAssigned.deliverableId;

      // same deliverable reorder
      if (fromDeliverableId === toDeliverableId) {
        const prev = assignedMapRef.current;
        const cur = [...(prev[fromDeliverableId] ?? [])];

        const oldIndex = cur.indexOf(from.taskId);
        const newIndex = cur.indexOf(overAssigned.taskId);
        if (oldIndex === -1 || newIndex === -1) return;

        const nextOrder = arrayMove(cur, oldIndex, newIndex);
        const nextMap = { ...prev, [fromDeliverableId]: nextOrder };

        setAssignedMap(nextMap);

        try {
          await persistOrder(fromDeliverableId, nextOrder);
        } catch (e) {
          console.error(e);
        }
        return;
      }

      // move across deliverables (drop onto another assigned card)
      {
        const prev = assignedMapRef.current;

        const fromList = [...(prev[fromDeliverableId] ?? [])].filter((x) => x !== from.taskId);
        const toList = [...(prev[toDeliverableId] ?? [])];

        const insertAt = toList.indexOf(overAssigned.taskId);
        if (insertAt >= 0) toList.splice(insertAt, 0, from.taskId);
        else toList.push(from.taskId);

        const nextMap = { ...prev, [fromDeliverableId]: fromList, [toDeliverableId]: toList };
        setAssignedMap(nextMap);

        try {
          await assignTaskLinksToDeliverable({
            projectId,
            cycleId,
            deliverableId: toDeliverableId,
            taskId: from.taskId,
          });

          await persistOrder(fromDeliverableId, fromList);
          await persistOrder(toDeliverableId, toList);
        } catch (e) {
          console.error(e);
        }
        return;
      }
    }

    // C) assigned -> deliverable dropzone (move to end)
    if (isActiveAssigned && overDeliverable) {
      const from = parseAssignedId(activeId);
      if (!from) return;

      const targetDeliverableId = overDeliverable;

      const prev = assignedMapRef.current;
      const fromList = [...(prev[from.deliverableId] ?? [])].filter((x) => x !== from.taskId);
      const toList = [...(prev[targetDeliverableId] ?? [])];

      if (!toList.includes(from.taskId)) toList.push(from.taskId);

      const nextMap = { ...prev, [from.deliverableId]: fromList, [targetDeliverableId]: toList };
      setAssignedMap(nextMap);

      try {
        await assignTaskLinksToDeliverable({
          projectId,
          cycleId,
          deliverableId: targetDeliverableId,
          taskId: from.taskId,
        });

        await persistOrder(from.deliverableId, fromList);
        await persistOrder(targetDeliverableId, toList);
      } catch (e) {
        console.error(e);
      }
      return;
    }
  }

  async function handleUnassign(taskId: string) {
    if (!cycleId) return;

    const prev = assignedMapRef.current;
    const next: Record<string, string[]> = {};
    for (const [delivId, ids] of Object.entries(prev)) {
      next[delivId] = ids.filter((x) => x !== taskId);
    }
    setAssignedMap(next);

    try {
      await unassignTaskLinks({ cycleId, taskId });
    } catch (e) {
      console.error(e);
    }
  }

  const groupsList = sortedIncludedGroups.map((g, index) => (
    <SortableGroup
      key={`${g.id}-${index}`}
      group={g}
      groupLabel={groupLabel(g.task_group_id)}
      deliverables={byGroup[g.task_group_id] ?? []}
      selectedId={selectedId}
      creating={creating}
      draft={draft}
      taskGroupOptions={taskGroupOptions}
      taskTypeOptions={taskTypeOptions}
      assignedMap={assignedMap}
      completedByTaskId={completedByTaskId}
      cycleId={cycleId}
      disabled={!isDragEnabled}
      onRemoveGroup={removeGroup}
      onDeleteDeliverable={async (deliverableId) => {
        await handleDeleteDeliverable(deliverableId);
      }}
      onSelectDeliverable={(id) => {
        setCreating(false);
        setDraft(null);
        setSelectedId(id);
      }}
      onPatchDeliverable={onPatchDeliverable}
      onCancelCreate={() => {
        setCreating(false);
        setDraft(null);
      }}
      onCommitCreate={commitCreate}
      onSetDraft={setDraft}
      onStartCreate={startCreate}
      onUnassignFromDeliverable={handleUnassign}
    />
  ));

  const cycleKeyForPdf = cycle ? `cycle-${cycle.cycle_index}` : null;

  const dndTree = (
    <>
      {/* ===== UNASSIGNED COMPLETED LINKS ===== */}
      <div>
        <div className="del-group-title" style={{ marginBottom: 8 }}>
          Work completed links
        </div>

        {unassignedGroups.length ? (
          <div style={{ display: "grid", gap: 10 }}>
            <SortableContext
              items={unassignedGroups.map((g) => dragId.task(g.task_id))}
              strategy={verticalListSortingStrategy}
            >
              {unassignedGroups.map((g) => (
                <DraggableTaskGroupCard key={g.task_id} group={g} />
              ))}
            </SortableContext>
          </div>
        ) : (
          <div className="muted"></div>
        )}
      </div>

      {/* ===== DELIVERABLES SECTION ===== */}
      <div className="del-group-wrap">
        <div
          className="del-group-title"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div>Deliverables</div>

          <div className="del-group-title__btns" style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {addingGroup ? (
              <>
                <ComboBox
                  placeholder="Select a group…"
                  value={String(
                    groupOptionsForPicker.find((o) => o.value === groupPickId)?.label ?? ""
                  )}
                  options={groupOptionsForPicker}
                  onChange={() => {}}
                  onSelect={(opt) => setGroupPickId(opt.value)}
                  onCommit={() => {}}
                />

                <button
                  className="icon-btn"
                  type="button"
                  onClick={commitAddGroup}
                  disabled={!groupPickId}
                  aria-label="Add group"
                >
                  <Icon name="plus" />
                </button>

                <button
                  className="icon-btn danger"
                  type="button"
                  onClick={() => {
                    setAddingGroup(false);
                    setGroupPickId("");
                  }}
                  aria-label="Cancel"
                >
                  <Icon name="delete" />
                </button>
              </>
            ) : (
              <button
                className="icon-btn"
                type="button"
                onClick={() => setAddingGroup(true)}
                aria-label="Add group"
              >
                <Icon name="plus" />
              </button>
            )}
          </div>
        </div>

        <SortableContext items={sortedIncludedGroups.map((g) => g.id)} strategy={verticalListSortingStrategy}>
          {groupsList}
        </SortableContext>
      </div>
    </>
  );

  const nonDndTree = (
    <>
      {/* UNASSIGNED (no drag) */}
      <div style={{ marginTop: 14 }}>
        <div className="del-group-title" style={{ marginBottom: 8 }}>
          Completed work links
        </div>

        {unassignedGroups.length ? (
          <div style={{ display: "grid", gap: 10 }}>
            {unassignedGroups.map((g) => (
              <div key={g.task_id} className="task-links-group">
                <div style={{ minWidth: 0, flex: "1 1 0" }}>
                  <div className="h4" style={{ margin: 0 }}>
                    {g.task_name || "Task"}
                  </div>
                  <div className="muted" style={{ marginTop: 4 }}>
                    {g.links.length} links{g.date_completed ? ` • ${g.date_completed}` : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="muted">No completed tasks with links in this cycle.</div>
        )}
      </div>

      {/* DELIVERABLES (no drag) */}
      <div className="del-group-wrap" style={{ marginTop: 16 }}>
        <div
          className="del-group-title"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div>Deliverables</div>

          <div className="del-group-title__btns" style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {addingGroup ? (
              <>
                <ComboBox
                  placeholder="Select a group…"
                  value={String(
                    groupOptionsForPicker.find((o) => o.value === groupPickId)?.label ?? ""
                  )}
                  options={groupOptionsForPicker}
                  onChange={() => {}}
                  onSelect={(opt) => setGroupPickId(opt.value)}
                  onCommit={() => {}}
                />

                <button
                  className="icon-btn"
                  type="button"
                  onClick={commitAddGroup}
                  disabled={!groupPickId}
                  aria-label="Add group"
                >
                  <Icon name="plus" />
                </button>

                <button
                  className="icon-btn danger"
                  type="button"
                  onClick={() => {
                    setAddingGroup(false);
                    setGroupPickId("");
                  }}
                  aria-label="Cancel"
                >
                  <Icon name="delete" />
                </button>
              </>
            ) : (
              <button
                className="icon-btn"
                type="button"
                onClick={() => setAddingGroup(true)}
                aria-label="Add group"
              >
                <Icon name="plus" />
              </button>
            )}
          </div>
        </div>

        {groupsList}
      </div>
    </>
  );

  return (
    <div className="module-card" data-entity="deliverables">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
        <div className="module-card__title">{cycle ? `Month ${cycle.cycle_index}` : "Current Cycle"}</div>
        <div className="module-card__kicker">{cycle ? fmtRange(cycle.period_start, cycle.period_end) : "Reporting"}</div>
      </div>

      {isDragEnabled ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          {dndTree}
        </DndContext>
      ) : (
        nonDndTree
      )}

      {/* ===== DIVIDER ===== */}
      <div style={{ borderTop: "1px solid var(--border-color, #e0e0e0)", marginTop: 16 }} />

      {/* ===== REPORT GENERATION SECTION ===== */}
      <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
        <div className="del-group-title">Report Generation</div>

        {cycleKeyForPdf && <GenerateReportPdfButton cycleId={cycleKeyForPdf} />}

        <ReportPdfUpload companyId={companyId} projectId={projectId} cycleId={cycleKeyForPdf || ""} />

        <ReportVideoUpload
          companyId={companyId}
          projectId={projectId}
          cycleId={cycleKeyForPdf || ""}
          currentVideoUrl={currentVideoUrl}
        />

        {(currentPdfUrl || currentVideoUrl) && (
          <>
            <div style={{ borderTop: "1px solid var(--border-color, #e0e0e0)", marginTop: 8 }} />
            <div>
              <div className="label" style={{ marginBottom: 8 }}>
                Current Report Status
              </div>

              {currentPdfUrl && (
                <div style={{ marginBottom: 8 }}>
                  <a href={currentPdfUrl} target="_blank" rel="noreferrer" className="link">
                    📄 View PDF Report
                  </a>
                </div>
              )}

              {currentVideoUrl && (
                <div>
                  <a
                    href={currentVideoUrl.replace("/embed/", "/share/")}
                    target="_blank"
                    rel="noreferrer"
                    className="link"
                  >
                    🎥 View Video Report
                  </a>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
