"use client";

import * as React from "react";
import {
  listSectionTemplates,
  loadSectionTemplate,
  deleteSectionTemplate,
  type SectionTemplate,
} from "@/lib/tasks/templates/actions";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onTemplateLoaded: () => void;
};

export default function TemplatesModal({ isOpen, onClose, onTemplateLoaded }: Props) {
  const [templates, setTemplates] = React.useState<SectionTemplate[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (isOpen) {
      loadTemplates();
    }
  }, [isOpen]);

  async function loadTemplates() {
    setLoading(true);
    setError("");
    try {
      const data = await listSectionTemplates();
      setTemplates(data);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load templates");
    } finally {
      setLoading(false);
    }
  }

  async function handleLoad(templateId: string) {
    setError("");
    try {
      await loadSectionTemplate(templateId);
      onTemplateLoaded();
      onClose();
    } catch (e: any) {
      setError(e?.message ?? "Failed to load template");
    }
  }

  async function handleDelete(templateId: string) {
    if (!confirm("Delete this template?")) return;

    setError("");
    try {
      await deleteSectionTemplate(templateId);
      setTemplates((prev) => prev.filter((t) => t.id !== templateId));
    } catch (e: any) {
      setError(e?.message ?? "Failed to delete template");
    }
  }

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Load Template</h2>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <div className="muted">Loading templates...</div>
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : templates.length === 0 ? (
            <div className="muted">No templates saved yet.</div>
          ) : (
            <div className="templates-list">
              {templates.map((template) => (
                <div key={template.id} className="template-item">
                  <div className="template-info">
                    <div className="template-name">{template.name}</div>
                    <div className="template-meta muted">
                      {template.section_name} •{" "}
                      {template.template_data.tasks.length} task
                      {template.template_data.tasks.length !== 1 ? "s" : ""}
                    </div>
                  </div>

                  <div className="template-actions">
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => handleLoad(template.id)}
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline"
                      onClick={() => handleDelete(template.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}