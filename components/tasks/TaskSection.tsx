"use client";

import * as React from "react";
import type { TaskSection as TaskSectionType } from "@/lib/tasks/types";
import PmIcon from "../ui/icons";

import { useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Span } from "next/dist/trace";

type Props = {
  section: TaskSectionType | null; // null = General/Unsectioned
  count: number;
  children: React.ReactNode;

  // ✅ DnD
  droppableId?: string;
  isSortable?: boolean; // only true for real sections

  onAddTask?: (sectionId: string | null) => void;
  onDuplicateSection?: (sectionId: string) => void;
  onRenameSection?: (sectionId: string) => void;
  onSaveAsTemplate?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;
};

export default function TaskSection({
  section,
  count,
  children,
  droppableId,
  isSortable = false,
  onAddTask,
  onDuplicateSection,
  onRenameSection,
  onSaveAsTemplate,
  onDeleteSection,
}: Props) {
  const [isExpanded, setIsExpanded] = React.useState(true);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const containerId = droppableId ?? (section?.id ?? "__none__");

  // ✅ droppable body so tasks can be dropped into empty sections
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: containerId });

  // ✅ sortable section (reorder sections)
  const sortable = useSortable({
    id: section?.id ?? "__unsortable__",
    data: { type: "section" },
    disabled: !isSortable || !section?.id,
  });

  const sectionStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
    opacity: sortable.isDragging ? 0.65 : 1,
  };

  // Close menu when clicking outside
  React.useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const handleAddTask = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddTask?.(section?.id ?? null);
  };

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExpanded((prev) => !prev);
  };

  const handleMenuToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen((prev) => !prev);
  };

  const handleDuplicate = () => {
    if (section?.id) onDuplicateSection?.(section.id);
    setMenuOpen(false);
  };

  const handleRename = () => {
    if (section?.id) onRenameSection?.(section.id);
    setMenuOpen(false);
  };

  const handleSaveTemplate = () => {
    if (section?.id) onSaveAsTemplate?.(section.id);
    setMenuOpen(false);
  };

  const handleDelete = () => {
    if (section?.id) onDeleteSection?.(section.id);
    setMenuOpen(false);
  };

  // ✅ only real sections get the kebab menu
  const showMenu = section !== null;

  // ✅ hide plus for General (null)
  const showAdd = section !== null;

  return (
    <div
      ref={sortable.setNodeRef}
      className="task-section"
      data-section={section?.id ?? "none"}
      style={sectionStyle}
    >
      <div className="task-section__header">
        {/* ✅ Section drag handle (reorders sections) */}
        {isSortable && section?.id ? (
          <span
            className="task-section__drag"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            title="Drag to reorder section"
          >
            <button
              type="button"
              className="icon-btn drag-handle"
              aria-label="Drag section"
              {...sortable.attributes}
              {...sortable.listeners}
            >
              <PmIcon name="drag" />
            </button>
          </span>
        ) : null}

        <button
          type="button"
          className="task-section__caret"
          onClick={handleToggleExpand}
          aria-label={isExpanded ? "Collapse section" : "Expand section"}
          aria-expanded={isExpanded}
        >
          <PmIcon name="caret" />
        </button>

        <div className="task-section__title">
          <span className="task-section__name">{section?.name ?? "General"}</span>
          <span className="task-section__count">({count})</span>
        </div>
             

        <div className="task-section__actions">
          {showAdd && (
            <button
              type="button"
              className="task-section__add-btn"
              onClick={handleAddTask}
              aria-label="Add task to section"
              title="Add task"
            >
              <PmIcon name="plus" />
            </button>
          )}

          {showMenu && (
            <div className="task-section__menu" ref={menuRef}>
              <button
                type="button"
                className="task-section__menu-btn"
                onClick={handleMenuToggle}
                aria-label="Section options"
                title="More options"
              >
                <PmIcon name="more" />
              </button>

              {menuOpen && (
                <div className="task-section__dropdown">
                  <button type="button" className="task-section__menu-item" onClick={handleRename}>
                    <PmIcon name="edit" />
                    <span>Rename</span>
                  </button>

                  <button type="button" className="task-section__menu-item" onClick={handleDuplicate}>
                    <PmIcon name="duplicate" />
                    <span>Duplicate</span>
                  </button>

                  <button type="button" className="task-section__menu-item" onClick={handleSaveTemplate}>
                    <PmIcon name="save" />
                    <span>Save as Template</span>
                  </button>

                  <div className="task-section__menu-divider" />

                  <button
                    type="button"
                    className="task-section__menu-item task-section__menu-item--danger"
                    onClick={handleDelete}
                  >
                    <PmIcon name="delete" />
                    <span>Delete Section</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
         
      </div>

      {isExpanded && (
        <div ref={setDropRef} className="task-card-grid" data-over={isOver ? "true" : "false"}>
          {children}
        </div>
      )}
    </div>
    
  );
  
}
