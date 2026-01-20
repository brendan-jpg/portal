"use client";

import * as React from "react";
import InlineTaskCard from "@/components/tasks/InlineTaskCard";
import InlineTaskCreator from "@/components/tasks/InlineTaskCreator";
import TaskSection from "@/components/tasks/TaskSection";
import type { Task, TaskSection as TaskSectionType, Option } from "@/lib/tasks/types";

import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";

import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";

const NONE_KEY = "__none__";

type Props = {
  tasks: Task[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  roleSlug?: string | null;

  sections?: TaskSectionType[];

  selectedTaskId?: string | null;
  onSelectTask: (id: string) => void;

  onPatchTask: (taskId: string, patch: Partial<Task>) => void;

  onAddTaskToSection?: (sectionId: string | null) => void;
  onDuplicateSection?: (sectionId: string) => void;
  onRenameSection?: (sectionId: string) => void;
  onSaveAsTemplate?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;

  onReorderSections?: (next: TaskSectionType[]) => void | Promise<void>;

  creatingSection?: boolean;
  creatingTask?: boolean;
  draftTaskName?: string;
  draftTaskDueDate?: Date | null;
  onDraftTaskNameChange?: (name: string) => void;
  onDraftTaskDueDateChange?: (date: Date | null) => void;
  onSaveInlineTask?: () => void | Promise<void>;
  onCancelInlineTask?: () => void;
  onCreateSection?: (name: string) => Promise<void>;
  onCancelCreateSection?: () => void;
  railRef?: React.RefObject<HTMLElement | null>;
};

function sortSectionsStable(sections: TaskSectionType[]) {
  return [...sections].sort((a, b) => {
    const ao = a.sort_order ?? 0;
    const bo = b.sort_order ?? 0;
    if (ao !== bo) return ao - bo;
    return String(a.name ?? "").localeCompare(String(b.name ?? ""));
  });
}

function groupTasksBySection(tasks: Task[], sections: TaskSectionType[] | undefined) {
  const map = new Map<string, Task[]>();

  const add = (key: string, t: Task) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(t);
  };

  for (const t of tasks) {
    const key = t.section_id ?? NONE_KEY;
    add(key, t);
  }

  for (const s of sections ?? []) {
    if (!map.has(s.id)) map.set(s.id, []);
  }

  if (!map.has(NONE_KEY)) map.set(NONE_KEY, []);
  return map;
}

export default function TasksList({
  tasks,
  projectOptions,
  ownerOptions,
  taskTypeOptions,
  roleSlug,
  sections,
  selectedTaskId,
  onSelectTask,
  onPatchTask,
  onAddTaskToSection,
  onDuplicateSection,
  onRenameSection,
  onSaveAsTemplate,
  onDeleteSection,
  onReorderSections,
  creatingSection,
  creatingTask,
  draftTaskName,
  draftTaskDueDate,
  onDraftTaskNameChange,
  onDraftTaskDueDateChange,
  onSaveInlineTask,
  onCancelInlineTask,
  onCreateSection,
  onCancelCreateSection,
  railRef,
}: Props) {
  // ✅ mount gate (for hydration mismatch)
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const [newSectionName, setNewSectionName] = React.useState("");
  const sectionInputRef = React.useRef<HTMLInputElement>(null);
  const [creatingSectionTaskId, setCreatingSectionTaskId] = React.useState<string | null>(null);

  const [localSections, setLocalSections] = React.useState<TaskSectionType[]>(() =>
    sortSectionsStable(sections ?? [])
  );
  React.useEffect(() => {
    setLocalSections(sortSectionsStable(sections ?? []));
  }, [sections]);

  const taskMap = React.useMemo(
    () => groupTasksBySection(tasks ?? [], localSections),
    [tasks, localSections]
  );
  const unsectioned = taskMap.get(NONE_KEY) ?? [];

  React.useEffect(() => {
    if (creatingSection && sectionInputRef.current) sectionInputRef.current.focus();
  }, [creatingSection]);

  // ✅ IMPORTANT: hooks must be called every render (even if we don't render DnD yet)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleCreateSection = async () => {
    const name = newSectionName.trim();
    if (!name || !onCreateSection) return;
    await onCreateSection(name);
    setNewSectionName("");
  };

  async function handleDragEnd(e: DragEndEvent) {
    const activeId = String(e.active.id);
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId) return;

    const type = (e.active.data.current as any)?.type as "task" | "section" | undefined;

    if (type === "section") {
      if (activeId === overId) return;

      const oldIndex = localSections.findIndex((s) => String(s.id) === activeId);
      const newIndex = localSections.findIndex((s) => String(s.id) === overId);
      if (oldIndex < 0 || newIndex < 0) return;

      const next = arrayMove(localSections, oldIndex, newIndex).map((s, idx) => ({
        ...s,
        sort_order: idx,
      }));

      setLocalSections(next);
      await onReorderSections?.(next);
      return;
    }

    if (type === "task") {
      const fromSectionId = ((e.active.data.current as any)?.sectionId ?? NONE_KEY) as string;
      const toSectionId = overId;

      if (toSectionId !== NONE_KEY && localSections.every((s) => s.id !== toSectionId)) return;
      if (fromSectionId === toSectionId) return;

      onPatchTask(activeId, { section_id: toSectionId === NONE_KEY ? null : toSectionId });
      return;
    }
  }

  const sectionIds = React.useMemo(() => localSections.map((s) => s.id), [localSections]);

  // Shared UI bits
  const inlineSectionCreator = creatingSection ? (
    <div className="task-section">
      <div className="task-section__header">
        <input
          ref={sectionInputRef}
          type="text"
          className="input-raw task-section__name"
          placeholder="Section name"
          value={newSectionName}
          onChange={(e) => setNewSectionName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleCreateSection();
            } else if (e.key === "Escape") {
              onCancelCreateSection?.();
              setNewSectionName("");
            }
          }}
          onBlur={() => {
            if (newSectionName.trim()) handleCreateSection();
            else onCancelCreateSection?.();
          }}
          style={{ flex: 1, maxWidth: "400px" }}
        />
      </div>
    </div>
  ) : null;

  const inlineTaskCreatorTop = creatingTask ? (
    <InlineTaskCreator
      value={draftTaskName ?? ""}
      onChange={(value) => onDraftTaskNameChange?.(value)}
      dueDate={draftTaskDueDate ?? null}
      onDueDateChange={(date) => onDraftTaskDueDateChange?.(date)}
      onSave={() => onSaveInlineTask?.()}
      onCancel={() => onCancelInlineTask?.()}
      railRef={railRef}
    />
  ) : null;

  // --------------------------
  // ✅ SSR-safe render (no DnD context)
  // --------------------------
  if (!mounted) {
    return (
      <>
        {inlineSectionCreator}
        {inlineTaskCreatorTop}

        <TaskSection section={null} count={unsectioned.length} droppableId={NONE_KEY} isSortable={false}>
          {unsectioned.map((t) => (
            <InlineTaskCard
              key={t.id}
              task={t}
              projectOptions={projectOptions}
              taskTypeOptions={taskTypeOptions}
              roleSlug={roleSlug}
              onPatchTask={onPatchTask}
              isActive={selectedTaskId === t.id}
              onOpen={() => onSelectTask(t.id)}
              dndSectionId={NONE_KEY}
            />
          ))}
        </TaskSection>

        {localSections.map((s) => {
          const list = taskMap.get(s.id) ?? [];
          const isCreatingTaskHere = creatingSectionTaskId === s.id;

          return (
            <TaskSection
              key={s.id}
              section={s}
              count={list.length}
              droppableId={s.id}
              isSortable={false}
              onAddTask={(sectionId) => {
                setCreatingSectionTaskId(sectionId);
                onAddTaskToSection?.(sectionId);
              }}
              onDuplicateSection={onDuplicateSection}
              onRenameSection={onRenameSection}
              onSaveAsTemplate={onSaveAsTemplate}
              onDeleteSection={onDeleteSection}
            >
              {isCreatingTaskHere && (
                <InlineTaskCreator
                  value={draftTaskName ?? ""}
                  onChange={(value) => onDraftTaskNameChange?.(value)}
                  dueDate={draftTaskDueDate ?? null}
                  onDueDateChange={(date) => onDraftTaskDueDateChange?.(date)}
                  onSave={() => {
                    onSaveInlineTask?.();
                    setCreatingSectionTaskId(null);
                  }}
                  onCancel={() => {
                    onCancelInlineTask?.();
                    setCreatingSectionTaskId(null);
                  }}
                  railRef={railRef}
                />
              )}

              {list.map((t) => (
                <InlineTaskCard
                  key={t.id}
                  task={t}
                  projectOptions={projectOptions}
                  taskTypeOptions={taskTypeOptions}
                  roleSlug={roleSlug}
                  onPatchTask={onPatchTask}
                  isActive={selectedTaskId === t.id}
                  onOpen={() => onSelectTask(t.id)}
                  dndSectionId={s.id}
                />
              ))}
            </TaskSection>
          );
        })}
      </>
    );
  }

  // --------------------------
  // ✅ DnD render (client only)
  // --------------------------
  return (
    <>
      {inlineSectionCreator}
      {inlineTaskCreatorTop}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <TaskSection section={null} count={unsectioned.length} droppableId={NONE_KEY} isSortable={false}>
          {unsectioned.map((t) => (
            <InlineTaskCard
              key={t.id}
              task={t}
              projectOptions={projectOptions}
              taskTypeOptions={taskTypeOptions}
              roleSlug={roleSlug}
              onPatchTask={onPatchTask}
              isActive={selectedTaskId === t.id}
              onOpen={() => onSelectTask(t.id)}
              dndSectionId={NONE_KEY}
            />
          ))}
        </TaskSection>

        <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
          {localSections.map((s) => {
            const list = taskMap.get(s.id) ?? [];
            const isCreatingTaskHere = creatingSectionTaskId === s.id;

            return (
              <TaskSection
                key={s.id}
                section={s}
                count={list.length}
                droppableId={s.id}
                isSortable={true}
                onAddTask={(sectionId) => {
                  setCreatingSectionTaskId(sectionId);
                  onAddTaskToSection?.(sectionId);
                }}
                onDuplicateSection={onDuplicateSection}
                onRenameSection={onRenameSection}
                onSaveAsTemplate={onSaveAsTemplate}
                onDeleteSection={onDeleteSection}
              >
                {isCreatingTaskHere && (
                  <InlineTaskCreator
                    value={draftTaskName ?? ""}
                    onChange={(value) => onDraftTaskNameChange?.(value)}
                    dueDate={draftTaskDueDate ?? null}
                    onDueDateChange={(date) => onDraftTaskDueDateChange?.(date)}
                    onSave={() => {
                      onSaveInlineTask?.();
                      setCreatingSectionTaskId(null);
                    }}
                    onCancel={() => {
                      onCancelInlineTask?.();
                      setCreatingSectionTaskId(null);
                    }}
                    railRef={railRef}
                  />
                )}

                {list.map((t) => (
                  <InlineTaskCard
                    key={t.id}
                    task={t}
                    projectOptions={projectOptions}
                    taskTypeOptions={taskTypeOptions}
                    roleSlug={roleSlug}
                    onPatchTask={onPatchTask}
                    isActive={selectedTaskId === t.id}
                    onOpen={() => onSelectTask(t.id)}
                    dndSectionId={s.id}
                  />
                ))}
              </TaskSection>
            );
          })}
        </SortableContext>
      </DndContext>
    </>
  );
}
