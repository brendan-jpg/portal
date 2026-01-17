"use client";

import * as React from "react";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import ComboBox from "@/components/ui/ComboBox";
import type { ProjectDeliverable } from "@/lib/deliverables/types";

import Icon from "@/components/ui/icons";


type GroupOption = { id: string; label: string };
type TaskTypeOption = { id: string; label: string; groupId?: string | null };

type Props = {
  deliverable: ProjectDeliverable;

  taskGroupOptions: GroupOption[];
  taskTypeOptions: TaskTypeOption[];

  mode?: "edit" | "create";

  onPatchDeliverable?: (deliverableId: string, patch: Partial<ProjectDeliverable>) => void | Promise<void>;
  onCreate?: () => void | Promise<void>;
  onCancelCreate?: () => void;
  onDelete?: () => void | Promise<void>;
};

const FREQ_OPTIONS = [
  { value: "none", label: "None" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Biweekly" },
  { value: "monthly", label: "Monthly" },
] as const;

function isBlank(v: unknown) {
  return v == null || String(v).trim() === "";
}

function parseQtyOrNull(raw: string): number | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function normalizeFrequency(v: string | null | undefined) {
  const s = String(v ?? "").trim();
  if (!s) return "none";
  return s;
}

export default function DeliverableDetailsModule({
  deliverable,
  taskGroupOptions,
  taskTypeOptions,
  mode = "edit",
  onPatchDeliverable,
  onCreate,
  onCancelCreate,
  onDelete,
}: Props) {
  const isCreate = mode === "create";

  // ✅ Single source of truth: use the prop directly (controlled by parent in create mode)
  function patch(p: Partial<ProjectDeliverable>) {
    onPatchDeliverable?.(deliverable.id, p);
  }

  const qtyDraft = useInlineDraft<string>({
    value: String(deliverable.quantity ?? ""),
    onCommit: async (next) => {
      // In create mode, we still want the parent draft updated, not a DB write.
      patch({ quantity: parseQtyOrNull(next) });
    },
  });

  const taskInputDraft = useInlineDraft<string>({
    value: String(deliverable.task_type_custom ?? ""),
    onCommit: async (next) => {
      const t = String(next ?? "").trim();
      if (!t) {
        patch({ task_type_custom: null, task_type_id: null });
        return;
      }
      patch({ task_type_custom: t, task_type_id: null });
    },
  });

  function commitTaskTypeFromInput(text: string) {
    const t = String(text ?? "").trim();
    if (!t) {
      patch({ task_type_custom: null, task_type_id: null });
      return;
    }

    const match = taskTypeOptions.find((o) => o.label.toLowerCase() === t.toLowerCase());
    if (match) {
      patch({ task_type_id: match.id, task_type_custom: null });
      taskInputDraft.setDraft(match.label);
      return;
    }

    patch({ task_type_id: null, task_type_custom: t });
  }

  const freqValue = String(deliverable.frequency ?? "none");

  // Optional: filter by group if taskTypeOptions includes groupId
  const selectedGroupId = String(deliverable.task_group_id ?? "");
  const filteredTaskTypeOptions = React.useMemo(() => {
    const anyHaveGroup = taskTypeOptions.some((t) => Object.prototype.hasOwnProperty.call(t, "groupId"));
    if (!anyHaveGroup) return taskTypeOptions;
    if (!selectedGroupId) return taskTypeOptions;
    return taskTypeOptions.filter((t) => String(t.groupId ?? "") === selectedGroupId);
  }, [taskTypeOptions, selectedGroupId]);

  const canCreate = React.useMemo(() => {
    if (!isCreate) return false;
    const hasType = !isBlank(deliverable.task_type_id) || !isBlank(deliverable.task_type_custom);
    const hasQty = !isBlank(deliverable.quantity);
    return hasType || hasQty;
  }, [isCreate, deliverable.task_type_id, deliverable.task_type_custom, deliverable.quantity]);

  async function commitCreate() {
    if (!isCreate) return;
    if (!canCreate) return;
    await onCreate?.();
  }

  function onBlurCapture(e: React.FocusEvent) {
    if (!isCreate) return;

    const root = e.currentTarget as HTMLElement;
    const next = e.relatedTarget as HTMLElement | null;
    if (!root || !next) return;

    if (!root.contains(next)) {
      window.setTimeout(() => commitCreate(), 0);
    }
  }

  return (
    <div className="module-task-card__row__3" onBlurCapture={onBlurCapture}>

        <div className="field">
          <div className="label">Qty</div>
          <input
            className="input"
            type="number"
            value={qtyDraft.draft}
            onChange={(e) => qtyDraft.setDraft(e.target.value)}
            onBlur={qtyDraft.bind.onBlur}
          />
        </div>

        <div className="field">
          <div className="label">Task</div>
          <ComboBox
            placeholder="Pick or type…"
            value={String(taskInputDraft.draft ?? "")}
            options={filteredTaskTypeOptions.map((o) => ({ value: o.id, label: o.label }))}
            onChange={(text) => taskInputDraft.setDraft(text)}
            onSelect={(opt) => {
              taskInputDraft.setDraft(opt.label);
              patch({ task_type_id: opt.value, task_type_custom: null });
            }}
            onCommit={(text) => commitTaskTypeFromInput(text)}
          />
        </div>
      

      <div className="field-horz">
{isCreate ? (
  <>
    <button
      className="icon-btn danger"
      type="button"
      onClick={onCancelCreate}
      aria-label="Cancel"
    >
      <Icon name="delete" />
    </button>

    <button
      className="icon-btn"
      type="button"
      onClick={commitCreate}
      disabled={!canCreate}
      aria-label="Create"
    >
      <Icon name="plus" />
    </button>
  </>
) : (
  <button
    className="icon-btn danger"
    type="button"
    onClick={onDelete}
    aria-label="Delete"
  >
    <Icon name="delete" />
  </button>
)}

      </div>

    </div>
  );
}
