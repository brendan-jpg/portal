"use client";

import * as React from "react";
import type {
  ProjectDeliverable,
  ProjectDeliverableGroup,
} from "@/lib/deliverables/types";
import DeliverableDetailsModule from "@/components/projects/DeliverableDetailsModule";
import Icon from "@/components/ui/icons";
import ComboBox from "@/components/ui/ComboBox";

type Option = { id: string; label: string; groupId?: string | null };

type CycleMeta = {
  cycle_index: number;
  period_start: string | null;
  period_end: string | null;
};

type Props = {
  projectId: string;

  deliverables: ProjectDeliverable[];

  /** ✅ which groups are INCLUDED for this project’s report scope */
  deliverableGroups: ProjectDeliverableGroup[];

  /** ✅ all existing task groups (global taxonomy) for the "+ Add group" picker */
  taskGroupOptions: { id: string; label: string }[];

  /** ✅ task_types options (label must be task_types.name) */
  taskTypeOptions: Option[];

  cycle?: CycleMeta | null;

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

  // kept for upstream compatibility; we just don't render the button anymore
  onClose: () => void;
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

  if (a && b) return `${fmt(a)} – ${fmt(b)}`;
  if (a) return `${fmt(a)} – …`;
  if (b) return `… – ${fmt(b)}`;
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

  return (
    fromJoinedColumn ||
    fromJoinedObject ||
    fromOptions ||
    fromCustom ||
    "Task"
  );
}

function labelForDeliverable(
  d: ProjectDeliverable,
  taskTypeOptions: { id: string; label: string }[]
) {
  const qty = d.quantity != null ? String(d.quantity) : "";
  const freq =
    (d.frequency ?? "").trim() && d.frequency !== "none"
      ? ` • ${d.frequency}`
      : "";
  const type = resolveTaskTypeLabel(d, taskTypeOptions);
  return `${qty ? `${qty}× ` : ""}${type}${freq}`;
}

export default function DeliverablesRailModule({
  projectId,
  deliverables,
  deliverableGroups,
  taskGroupOptions,
  taskTypeOptions,
  cycle = null,
  onCreateDeliverable,
  onPatchDeliverable,
  onDeleteDeliverable,
  onCreateDeliverableGroup,
  onDeleteDeliverableGroup,
}: Props) {
  const [selectedId, setSelectedId] = React.useState<string | null>(
    deliverables[0]?.id ?? null
  );
  const [creating, setCreating] = React.useState(false);
  const [draft, setDraft] = React.useState<ProjectDeliverable | null>(null);

  const [addingGroup, setAddingGroup] = React.useState(false);
  const [groupPickId, setGroupPickId] = React.useState<string>("");

  React.useEffect(() => {
    if (!deliverables.length) {
      setSelectedId(null);
      return;
    }
    setSelectedId((prev) =>
      prev && deliverables.some((d) => d.id === prev) ? prev : deliverables[0].id
    );
  }, [deliverables]);

  const selected = React.useMemo(() => {
    if (!selectedId) return null;
    return deliverables.find((d) => d.id === selectedId) ?? null;
  }, [deliverables, selectedId]);

  const byGroup = React.useMemo(() => {
    const map: Record<string, ProjectDeliverable[]> = {};
    for (const d of deliverables) {
      const key = d.task_group_id ?? "ungrouped";
      (map[key] ??= []).push(d);
    }
    return map;
  }, [deliverables]);

  const includedGroupIds = React.useMemo(() => {
    return new Set((deliverableGroups ?? []).map((g) => g.task_group_id));
  }, [deliverableGroups]);

  const availableGroupsToAdd = React.useMemo(() => {
    return (taskGroupOptions ?? []).filter((g) => !includedGroupIds.has(g.id));
  }, [taskGroupOptions, includedGroupIds]);

  const sortedIncludedGroups = React.useMemo(() => {
    return [...(deliverableGroups ?? [])].sort(
      (a, b) => (a.sort_index ?? 0) - (b.sort_index ?? 0)
    );
  }, [deliverableGroups]);

  const groupOptionsForPicker = React.useMemo(
    () => availableGroupsToAdd.map((g) => ({ value: g.id, label: g.label })),
    [availableGroupsToAdd]
  );

  function groupLabel(taskGroupId: string) {
    return taskGroupOptions.find((g) => g.id === taskGroupId)?.label ?? "Group";
  }

  async function startCreate(taskGroupId?: string | null) {
    setCreating(true);
    setSelectedId(null); // ✅ ensures list highlights don't fight the inline editor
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

  async function removeSelected() {
    if (!selected) return;
    await onDeleteDeliverable(selected.id);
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

  return (
    <div className="module-card" data-entity="deliverables">
      <div
        className="module-card__top"
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <div>
          <div className="module-card__title">
            {cycle ? `Month ${cycle.cycle_index}` : "Deliverables"}
          </div>
          <div className="module-card__kicker">
            {cycle
              ? fmtRange(cycle.period_start, cycle.period_end)
              : "Work completed (this cycle)"}
          </div>
        </div>
      </div>

      {/* LIST */}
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
          <div>Reporting Groups</div>

          <div
            className="del-group-title__btns"
            style={{ display: "flex", gap: 8, alignItems: "center" }}
          >
            {addingGroup ? (
              <>
                <ComboBox
                  placeholder="Select a group…"
                  value={String(
                    groupOptionsForPicker.find((o) => o.value === groupPickId)
                      ?.label ?? ""
                  )}
                  options={groupOptionsForPicker}
                  onChange={() => {
                    // ignore free-typing (we only set via onSelect)
                  }}
                  onSelect={(opt) => setGroupPickId(opt.value)}
                  onCommit={() => {
                    // ignore manual commits (we only set via onSelect)
                  }}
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

        {sortedIncludedGroups.map((g) => {
          const groupId = g.task_group_id;
          const isDraftHere =
            creating &&
            draft &&
            String(draft.task_group_id ?? "") === String(groupId);

          return (
            <div className="del-group" key={g.id}>
              <div className="del-group-head">
                <div className="h4">{groupLabel(groupId)}</div>

                <button
                  className="icon-btn danger"
                  type="button"
                  onClick={() => removeGroup(groupId)}
                  aria-label="Remove group"
                >
                  <Icon name="delete" />
                </button>
              </div>

              <div className="del-group-body">
                <div className="del-group-body__list">
                  {(byGroup[groupId] ?? []).map((d) => {
                    const active = d.id === selectedId;

                    return (
                      <div
                        key={d.id}
                        className="del-group-body__list__item"
                      >
                        <button
                          className="icon-btn danger"
                          type="button"
                          aria-label="Delete deliverable"
                          onClick={async (e) => {
                            e.preventDefault();
                            e.stopPropagation();

                            await onDeleteDeliverable(d.id);

                            // if we just deleted the active one, clear selection;
                            // effect will re-select first available when props update
                            setSelectedId((prev) => (prev === d.id ? null : prev));
                            setCreating(false);
                            setDraft(null);
                          }}
                        >
                          <Icon name="delete" />
                        </button>

                        <button
                          type="button"
                          className={`row-item ${active ? "is-active" : ""}`}
                          onClick={() => {
                            setCreating(false);
                            setDraft(null);
                            setSelectedId(d.id);
                          }}
                        >
                          {labelForDeliverable(d, taskTypeOptions)}
                        </button>
                      </div>
                    );
                  })}

                  {/* ✅ Inline create tile now renders at the BOTTOM of the list */}
                  {isDraftHere && (
                    <DeliverableDetailsModule
                      deliverable={draft!}
                      taskGroupOptions={taskGroupOptions}
                      taskTypeOptions={taskTypeOptions}
                      mode="create"
                      onPatchDeliverable={(_, patch) => {
                        setDraft((prev) =>
                          prev ? ({ ...prev, ...patch } as ProjectDeliverable) : prev
                        );
                      }}
                      onCreate={commitCreate}
                      onCancelCreate={() => {
                        setCreating(false);
                        setDraft(null);
                      }}
                    />
                  )}
                </div>

                <button
                  className="del-group-body__btn icon-btn"
                  type="button"
                  onClick={() => startCreate(groupId)}
                  aria-label="Add deliverable"
                >
                  <Icon name="plus" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
