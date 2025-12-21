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
  onChange: (dataUrl: string, hasInk: boolean) => void;
}) {
  const ref = React.useRef<HTMLCanvasElement | null>(null);
  const drawing = React.useRef(false);
  const didDraw = React.useRef(false);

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

    // capture pointer so drawing stays smooth if pointer leaves canvas briefly
    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
  }

  function move(e: React.PointerEvent) {
    if (!drawing.current || !ref.current) return;
    const ctx = ref.current.getContext("2d")!;
    const p = getPos(e);

    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    // mark that ink exists
    if (!didDraw.current) didDraw.current = true;
  }

  function end() {
    if (!ref.current) return;
    if (!drawing.current) return;

    drawing.current = false;

    // Only emit signature if we actually drew
    if (didDraw.current) {
      onChange(ref.current.toDataURL("image/png"), true);
    } else {
      onChange("", false);
    }
  }

  function clear() {
    if (!ref.current) return;
    const ctx = ref.current.getContext("2d")!;
    ctx.clearRect(0, 0, ref.current.width, ref.current.height);
    didDraw.current = false;
    onChange("", false);
  }

  return (
    <div>
      <div className="pm-label" style={{ marginTop: 4, marginBottom: 1 }}>
        Signature
      </div>

      <canvas
        ref={ref}
        width={560}
        height={80}
        style={{
          width: "100%",
          height: 80,
          borderRadius: 10,
          border: "1px solid var(--pm-border, rgba(255,255,255,.12))",
          background: "var(--pm-surface, rgba(255,255,255,.04))",
          touchAction: "none",
          cursor: "crosshair",
        }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
      />

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 0 }}>
        <button className="pm-btn" type="button" onClick={clear}>
          Clear
        </button>
      </div>
    </div>
  );
}

function useNearBottom(thresholdPx = 240) {
  const [nearBottom, setNearBottom] = React.useState(false);

  React.useEffect(() => {
    function check() {
      const scrollY = window.scrollY || 0;
      const vh = window.innerHeight || 0;
      const full = document.documentElement?.scrollHeight ?? 0;
      const remaining = full - (scrollY + vh);
      setNearBottom(remaining <= thresholdPx);
    }

    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [thresholdPx]);

  return nearBottom;
}

export default function ProposalSignClient({ token, proposal }: Props) {
  const [name, setName] = React.useState(proposal.prospect_name ?? "");
  const [email, setEmail] = React.useState(proposal.prospect_email ?? "");

  const [sig, setSig] = React.useState("");
  const [hasInk, setHasInk] = React.useState(false);

  const [ack, setAck] = React.useState(false);

  const [pending, setPending] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [msg, setMsg] = React.useState("");

  // default closed
  const [pdfMenuOpen, setPdfMenuOpen] = React.useState(false);

  const nearBottom = useNearBottom(260);

  const alreadySigned = proposal.status === "signed";
  const canSign =
    !alreadySigned &&
    !done &&
    Boolean(name.trim()) &&
    Boolean(hasInk && sig) &&
    Boolean(ack) &&
    Boolean(nearBottom) &&
    !pending;

  async function handleSign() {
    if (alreadySigned || done) return;

    if (!nearBottom)
      return setMsg("Please scroll to the bottom before signing.");
    if (!ack) return setMsg("Please confirm you reviewed the proposal.");
    if (!name.trim()) return setMsg("Enter your name.");
    if (!hasInk || !sig) return setMsg("Please add your signature.");

    setPending(true);
    setMsg("");

    try {
      const res = await signProposal({
        token,
        signerName: name.trim(),
        signerEmail: email.trim() || null,
        signatureDataUrl: sig,
        userAgent: navigator.userAgent,
      });

     
      if (res.redirectTo) {
  window.location.href = res.redirectTo;
  return;
      }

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
    <div
      className={
        pending ? "pm-is-saving pm-proposal__final__wrap" : "pm-proposal__final__wrap"
      }
    >
      {/* Header */}
      <div className="pm-proposal__final__head"></div>

      {alreadySigned || done ? (
        <div className="pm-proposal__final__success pm-muted">
          ✅ Thanks — your signature has been recorded.
        </div>
      ) : (
        <>
          {!nearBottom ? (
            <div className="pm-proposal__final__hint pm-muted">
              Scroll to the bottom to enable signing.
            </div>
          ) : null}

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

          <div className="pm-proposal__final__sig">
            <SignaturePad
              onChange={(dataUrl, ink) => {
                setSig(dataUrl);
                setHasInk(ink);
              }}
            />
          </div>

          <label className="pm-proposal__final__ack pm-field">
            <input
              className="pm-proposal__final__ackCheck"
              type="checkbox"
              checked={ack}
              onChange={(e) => setAck(e.target.checked)}
            />
            <span className="pm-muted">
              I have reviewed the proposal above and agree to sign it.
            </span>
          </label>

          <div className="pm-proposal__final__cta">
            <button
              className="pm-create-btn"
              type="button"
              onClick={handleSign}
              disabled={!canSign}
              title={
                canSign
                  ? "Sign & Submit"
                  : !nearBottom
                  ? "Scroll to the bottom to enable signing."
                  : !ack
                  ? "Confirm you reviewed the proposal."
                  : !name.trim()
                  ? "Enter your name."
                  : !hasInk
                  ? "Add a signature."
                  : "Complete required fields."
              }
            >
              {pending ? "Signing…" : "Sign & Submit"}
            </button>
          </div>

          {msg ? <div className="pm-proposal__final__msg pm-muted">{msg}</div> : null}
        </>
      )}
    </div>
  );
}
