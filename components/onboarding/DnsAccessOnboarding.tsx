"use client";

import * as React from "react";
import { getRegistrarInstructions } from "@/lib/registrar/instructions";

type Props = {
  companyId: string;
  domain: string;
  registrar: string;
  onAccessGranted?: () => void;
};

export default function DnsAccessOnboarding({
  companyId,
  domain,
  registrar,
  onAccessGranted,
}: Props) {
  const [currentStep, setCurrentStep] = React.useState(0);
  const [completed, setCompleted] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const instructions = getRegistrarInstructions(registrar);

  async function handleComplete() {
    setSubmitting(true);

    try {
      const response = await fetch("/api/companies/grant-dns-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId }),
      });

      if (!response.ok) throw new Error("Failed to mark as complete");

      setCompleted(true);
      onAccessGranted?.();
    } catch (error) {
      console.error("Error:", error);
      alert("Failed to save. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (completed) {
    return (
      <div className="card" style={{ padding: 32, textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
        <h2 style={{ marginBottom: 8 }}>DNS Access Granted!</h2>
        <p className="muted">
          Thank you! Our team will set up your DNS configuration within 24 hours.
        </p>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: 24 }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ marginBottom: 8 }}>Grant DNS Access</h2>
        <div className="muted" style={{ fontSize: 14 }}>
          Domain: <strong>{domain}</strong>
        </div>
        <div className="muted" style={{ fontSize: 14 }}>
          Registrar: <strong>{registrar}</strong>
        </div>
        <div
          className="muted"
          style={{ fontSize: 13, marginTop: 12, display: "flex", alignItems: "center", gap: 8 }}
        >
          <span>⏱️</span>
          <span>Estimated time: {instructions.estimatedTime}</span>
        </div>
      </div>

      {/* Video (if available) */}
      {instructions.videoUrl && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>📺 Video Guide</div>
          <a
            href={instructions.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="button"
            style={{ display: "inline-block" }}
          >
            Watch Tutorial
          </a>
        </div>
      )}

      {/* Progress bar */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span className="muted" style={{ fontSize: 12 }}>
            Step {currentStep + 1} of {instructions.steps.length}
          </span>
          <span className="muted" style={{ fontSize: 12 }}>
            {Math.round(((currentStep + 1) / instructions.steps.length) * 100)}%
          </span>
        </div>
        <div
          style={{
            height: 4,
            background: "rgba(255,255,255,0.1)",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              background: "var(--primary, #4f9eff)",
              width: `${((currentStep + 1) / instructions.steps.length) * 100}%`,
              transition: "width 0.3s ease",
            }}
          />
        </div>
      </div>

      {/* Steps */}
      <div style={{ marginBottom: 24 }}>
        {instructions.steps.map((step, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;

          return (
            <div
              key={index}
              style={{
                padding: 16,
                marginBottom: 12,
                borderRadius: 12,
                border: `1px solid ${
                  isActive
                    ? "var(--primary, #4f9eff)"
                    : "rgba(255,255,255,0.1)"
                }`,
                background: isActive
                  ? "rgba(79, 158, 255, 0.05)"
                  : isCompleted
                  ? "rgba(255,255,255,0.02)"
                  : "transparent",
                opacity: isActive ? 1 : isCompleted ? 0.6 : 0.4,
              }}
            >
              <div style={{ display: "flex", gap: 12, alignItems: "start" }}>
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    background: isCompleted
                      ? "var(--success, #22c55e)"
                      : isActive
                      ? "var(--primary, #4f9eff)"
                      : "rgba(255,255,255,0.1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {isCompleted ? "✓" : index + 1}
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>
                    {step.title}
                  </div>
                  <div className="muted" style={{ fontSize: 14 }}>
                    {step.description}
                  </div>
                  {step.link && isActive && (
                    <a
                      href={step.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "inline-block",
                        marginTop: 8,
                        fontSize: 13,
                        color: "var(--primary, #4f9eff)",
                      }}
                    >
                      Open link →
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Notes */}
      {instructions.notes && instructions.notes.length > 0 && (
        <div
          style={{
            padding: 16,
            background: "rgba(79, 158, 255, 0.05)",
            border: "1px solid rgba(79, 158, 255, 0.2)",
            borderRadius: 12,
            marginBottom: 24,
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 14 }}>
            📌 Important Notes
          </div>
          <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13 }}>
            {instructions.notes.map((note, i) => (
              <li key={i} style={{ marginBottom: 4 }}>
                {note}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Navigation */}
      <div style={{ display: "flex", gap: 12, justifyContent: "space-between" }}>
        <button
          type="button"
          className="button"
          onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
          disabled={currentStep === 0}
          style={{ opacity: currentStep === 0 ? 0.5 : 1 }}
        >
          ← Previous
        </button>

        {currentStep < instructions.steps.length - 1 ? (
          <button
            type="button"
            className="button button-primary"
            onClick={() =>
              setCurrentStep(Math.min(instructions.steps.length - 1, currentStep + 1))
            }
          >
            Next →
          </button>
        ) : (
          <button
            type="button"
            className="button button-primary"
            onClick={handleComplete}
            disabled={submitting}
          >
            {submitting ? "Saving..." : "Mark as Complete ✓"}
          </button>
        )}
      </div>

      {/* Help */}
      <div
        className="muted"
        style={{ textAlign: "center", marginTop: 24, fontSize: 13 }}
      >
        Need help?{" "}
        <a href="mailto:support@youragency.com" style={{ color: "var(--primary)" }}>
          Contact our support team
        </a>
      </div>
    </div>
  );
}