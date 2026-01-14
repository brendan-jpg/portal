"use client";

import * as React from "react";

type Props = {
  isOpen: boolean;
  sectionName: string;
  taskCount: number;
  onConfirm: (deleteTasks: boolean) => void;
  onCancel: () => void;
};

export default function DeleteSectionModal({
  isOpen,
  sectionName,
  taskCount,
  onConfirm,
  onCancel,
}: Props) {
  const [deleteTasks, setDeleteTasks] = React.useState(true);

  // Reset when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setDeleteTasks(true);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    onConfirm(deleteTasks);
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-content modal-content--small"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Delete Section</h2>
          <button type="button" className="modal-close" onClick={onCancel}>
            ×
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-text">
            Are you sure you want to delete{" "}
            <strong>"{sectionName}"</strong>?
          </p>

          {taskCount > 0 && (
            <div className="delete-section-options">
              <label className="delete-section-checkbox">
                <input
                  type="checkbox"
                  checked={deleteTasks}
                  onChange={(e) => setDeleteTasks(e.target.checked)}
                />
                <span>
                  Also delete {taskCount} task{taskCount !== 1 ? "s" : ""} in
                  this section
                </span>
              </label>

              {!deleteTasks && (
                <p className="delete-section-note muted">
                  Tasks will be moved to unsectioned
                </p>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--outline"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={handleConfirm}
          >
            Delete {deleteTasks && taskCount > 0 ? "Section & Tasks" : "Section"}
          </button>
        </div>
      </div>
    </div>
  );
}