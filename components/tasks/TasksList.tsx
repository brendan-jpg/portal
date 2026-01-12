"use client";

import * as React from "react";
import InlineTaskCard from "@/components/tasks/InlineTaskCard";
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
}: Props) {
  // If sections aren't provided yet, fall back to old behavior.
  if (!sections || sections.length === 0) {
    return (
      <>
        {tasks.map((t) => (
          <InlineTaskCard
            key={t.id}
            task={t}
            projectOptions={projectOptions}
            ownerOptions={ownerOptions}
            taskTypeOptions={taskTypeOptions}
            roleSlug={roleSlug}
            onPatchTask={onPatchTask}
            isActive={selectedTaskId === t.id}
            onOpen={() => onSelectTask(t.id)}
          />
        ))}
      </>
    );
  }

  const groups = React.useMemo(() => {
    const map = new Map<string, Task[]>();
    const noneKey = "__none__";

    for (const t of tasks) {
      const key = t.section_id ?? noneKey;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }

    return { map, noneKey };
  }, [tasks]);

  const orderedSections = React.useMemo(() => {
    return [...sections].sort((a, b) => {
      if ((a.sort_order ?? 0) !== (b.sort_order ?? 0))
        return (a.sort_order ?? 0) - (b.sort_order ?? 0);
      return String(a.name ?? "").localeCompare(String(b.name ?? ""));
    });
  }, [sections]);

  const unsectioned = groups.map.get(groups.noneKey) ?? [];

  return (
    <>
      {unsectioned.map((t) => (
        <InlineTaskCard
          key={t.id}
          task={t}
          projectOptions={projectOptions}
          ownerOptions={ownerOptions}
          taskTypeOptions={taskTypeOptions}
          roleSlug={roleSlug}
          onPatchTask={onPatchTask}
          isActive={selectedTaskId === t.id}
          onOpen={() => onSelectTask(t.id)}
        />
      ))}

      {orderedSections.map((s) => {
        const list = groups.map.get(s.id) ?? [];

        return (
          <TaskSection
            key={s.id}
            section={s}
            count={list.length}
            onAddTask={onAddTaskToSection}
            onDuplicateSection={onDuplicateSection}
            onRenameSection={onRenameSection}
          >
            {list.map((t) => (
              <InlineTaskCard
                key={t.id}
                task={t}
                projectOptions={projectOptions}
                ownerOptions={ownerOptions}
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