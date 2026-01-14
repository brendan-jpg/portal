"use client";

import * as React from "react";
import InlineTaskCard from "@/components/tasks/InlineTaskCard";
import InlineTaskCreator from "@/components/tasks/InlineTaskCreator";
import TaskSection from "@/components/tasks/TaskSection";
import type { Task, TaskSection as TaskSectionType, Option } from "@/lib/tasks/types";

type Props = {
  tasks: Task[];
  projectOptions: Option[];
  ownerOptions: Option[];
  taskTypeOptions: Option[];
  roleSlug?: string | null;

  sections?: TaskSectionType[];

  // selection
  selectedTaskId?: string | null;
  onSelectTask: (id: string) => void;

  onPatchTask: (taskId: string, patch: Partial<Task>) => void;

  // section handlers
  onAddTaskToSection?: (sectionId: string | null) => void;
  onDuplicateSection?: (sectionId: string) => void;
  onRenameSection?: (sectionId: string) => void;
  onSaveAsTemplate?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;

  // inline creation
  creatingSection?: boolean;
  creatingTask?: boolean;
  draftTaskName?: string;
  draftTaskDueDate?: Date | null;
  onDraftTaskNameChange?: (name: string) => void;
  onDraftTaskDueDateChange?: (date: Date | null) => void;
  onSaveInlineTask?: () => void;
  onCancelInlineTask?: () => void;
  onCreateSection?: (name: string) => Promise<void>;
  onCancelCreateSection?: () => void;
  railRef?: React.RefObject<HTMLElement | null>;
};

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
  const [newSectionName, setNewSectionName] = React.useState("");
  const sectionInputRef = React.useRef<HTMLInputElement>(null);
  const [creatingSectionTaskId, setCreatingSectionTaskId] = React.useState<string | null>(null);

  // Always call useMemo hooks before any conditional returns
  const groups = React.useMemo(() => {
    if (!sections || sections.length === 0) return null;
    
    const map = new Map<string, Task[]>();
    const noneKey = "__none__";

    for (const t of tasks) {
      const key = t.section_id ?? noneKey;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }

    return { map, noneKey };
  }, [tasks, sections]);

  const orderedSections = React.useMemo(() => {
    if (!sections || sections.length === 0) return [];
    
    return [...sections].sort((a, b) => {
      if ((a.sort_order ?? 0) !== (b.sort_order ?? 0))
        return (a.sort_order ?? 0) - (b.sort_order ?? 0);
      return String(a.name ?? "").localeCompare(String(b.name ?? ""));
    });
  }, [sections]);

  // Focus section input when creating
  React.useEffect(() => {
    if (creatingSection && sectionInputRef.current) {
      sectionInputRef.current.focus();
    }
  }, [creatingSection]);

  const handleCreateSection = async () => {
    const name = newSectionName.trim();
    if (!name || !onCreateSection) return;

    await onCreateSection(name);
    setNewSectionName("");
  };

  const unsectioned = groups ? (groups.map.get(groups.noneKey) ?? []) : tasks;

  return (
    <>
      {/* Inline section creation */}
      {creatingSection && (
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
                if (newSectionName.trim()) {
                  handleCreateSection();
                } else {
                  onCancelCreateSection?.();
                }
              }}
              style={{ flex: 1, maxWidth: "400px" }}
            />
          </div>
        </div>
      )}

      {/* Inline task creation (at top, unsectioned) */}
      {creatingTask && (
        <InlineTaskCreator
          value={draftTaskName ?? ""}
          onChange={(value) => onDraftTaskNameChange?.(value)}
          dueDate={draftTaskDueDate ?? null}
          onDueDateChange={(date) => onDraftTaskDueDateChange?.(date)}
          onSave={() => onSaveInlineTask?.()}
          onCancel={() => onCancelInlineTask?.()}
          railRef={railRef}
        />
      )}

      {/* Unsectioned tasks */}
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
        />
      ))}

      {/* Sectioned tasks */}
      {orderedSections.map((s) => {
        const list = groups ? (groups.map.get(s.id) ?? []) : [];
        const isCreatingTaskHere = creatingSectionTaskId === s.id;

        return (
          <TaskSection
            key={s.id}
            section={s}
            count={list.length}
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
              />
            ))}
          </TaskSection>
        );
      })}
    </>
  );
}