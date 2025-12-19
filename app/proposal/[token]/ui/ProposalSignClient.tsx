"use client";

import * as React from "react";
import type { DealProposal } from "@/lib/deals/deal-proposals/types";
import { signProposal } from "@/lib/deals/deal-proposals/actions";

type Props = {
  token: string;
  proposal: DealProposal;
};

function SignaturePad({
  onChange,
}: {
  onChange: (dataUrl: string) => void;
}) {
  const ref = React.useRef<HTMLCanvasElement | null>(null);
  const drawing = React.useRef(false);

  function getPos(e: React.PointerEvent) {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function start(e: React.PointerEvent) {
    if (!ref.current) return;
    drawing.current = true;
    const ctx = ref.current.getContext("2d")!;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  }

  function move(e: React.PointerEvent) {
    if (!drawing.current || !ref.current) return;
    const ctx = ref.current.getContext("2d")!;
    const p = getPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function end() {
    if (!drawing.current || !ref.current) return;
    drawing.current = false;
    onChange(ref.current.toDataURL("image/png"));
  }

  function clear() {
    if (!ref.current) return;
    const ctx = ref.current.getContext("2d")!;
    ctx.clearRect(0, 0, ref.current.width, ref.current.height);
    onChange("");
  }

  return (
    <div className="pm-card" style={{ padding: 12 }}>
      <div className="pm-label" style={{ marginBottom: 8 }}>
        Signature
      </div>

      <canvas
        ref={ref}
        width={560}
        height={160}
        style={{
          width: "100%",
          height: 160,
          borderRadius: 10,
          border: "1px solid var(--pm-border, rgba(255,255,255,.12))",
          background: "var(--pm-surface, rgba(255,255,255,.04))",
          touchAction: "none",
        }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
      />

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
        <button className="pm-btn" type="button" onClick={clear}>
          Clear
        </button>
      </div>
    </div>
  );
}

export default function ProposalSignClient({ token, proposal }: Props) {
  const [name, setName] = React.useState(proposal.prospect_name ?? "");
  const [email, setEmail] = React.useState(proposal.prospect_email ?? "");
  const [sig, setSig] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [msg, setMsg] = React.useState("");

  async function handleSign() {
    if (!name.trim()) return setMsg("Enter your name.");
    if (!sig) return setMsg("Please add your signature.");

    setPending(true);
    setMsg("");

    try {
      await signProposal({
        token,
        signerName: name.trim(),
        signerEmail: email.trim() || null,
        signatureDataUrl: sig,
        userAgent: navigator.userAgent,
      });

      setDone(true);
      setMsg("Signed successfully.");
    } catch (e: any) {
      console.error(e);
      setMsg(e?.message ?? "Signing failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={pending ? "pm-is-saving" : undefined}>
      <div className="pm-card" style={{ padding: 16 }}>
        <div className="pm-label">Proposal review</div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>
          {proposal.status === "signed" ? "Already signed" : "Ready to sign"}
        </div>
        <div className="pm-muted" style={{ marginTop: 6 }}>
          Version {proposal.version} • Status: <strong>{proposal.status}</strong>
        </div>

        {done || proposal.status === "signed" ? (
          <div style={{ marginTop: 14 }} className="pm-muted">
            ✅ Thanks — your signature has been recorded.
          </div>
        ) : (
          <>
            <div className="pm-divider-1" role="separator" style={{ margin: "14px 0" }} />

            <div className="pm-grid-2">
              <label className="pm-field">
                <span className="pm-label">Name</span>
                <input
                  className="pm-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </label>

              <label className="pm-field">
                <span className="pm-label">Email (optional)</span>
                <input
                  className="pm-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                />
              </label>
            </div>

            <div style={{ marginTop: 12 }}>
              <SignaturePad onChange={setSig} />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
              <button
                className="pm-create-btn"
                type="button"
                onClick={handleSign}
                disabled={pending}
              >
                {pending ? "Signing…" : "Sign & Submit"}
              </button>
            </div>

            {msg ? <div className="pm-muted" style={{ marginTop: 10 }}>{msg}</div> : null}
          </>
        )}
      </div>
    </div>
  );
}
