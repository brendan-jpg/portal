"use client";

import * as React from "react";
import { useOutsideClick } from "@/components/shared/useOutsideClick";
import { CompactDateField } from "@/components/ui/DatePicker";

type Props = {
  value: string;
  onChange: (value: string) => void;
  dueDate: Date | null;
  onDueDateChange: (date: Date | null) => void;
  onSave: () => void;
  onCancel: () => void;
  railRef?: React.RefObject<HTMLElement | null>;
};

export default function InlineTaskCreator({ 
  value, 
  onChange, 
  dueDate,
  onDueDateChange,
  onSave, 
  onCancel,
  railRef,
}: Props) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const cardRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Save on outside click (but ignore clicks on the rail)
  useOutsideClick(
    cardRef, 
    () => {
      if (value.trim()) {
        onSave();
      } else {
        onCancel();
      }
    },
    {
      ignoreRefs: railRef ? [railRef] : [],
    }
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (value.trim()) {
        onSave();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
    }
  };

  return (
    <div ref={cardRef} className="task-card" data-creating="true" data-active="true">
      <div className="task-card__bar">
        <span className="task-card__bar-left">
          <span className="task-card__icon task-icon"></span>

          <span className="task-card__bar-title">
            <span className="task-card__qty">(0)</span>
            <span className="task-card__dash"> - </span>

            <input
              ref={inputRef}
              type="text"
              placeholder="Task name..."
              className="input-raw expander-text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}

            />
          </span>
        </span>

        <span className="task-card__bar-right">
          <CompactDateField
            className="input"
            value={dueDate}
            onChange={onDueDateChange}
          />
        </span>
      </div>
    </div>
  );
}