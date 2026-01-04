"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

export default function LoginForm({ next }: { next: string }) {
  const router = useRouter();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error } = await supabaseBrowser.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);
    if (error) return setError(error.message);

    // ✅ CHANGED: Go directly to the next page instead of /post-sign-in
    router.replace(next);
    router.refresh(); // Refresh to update server components with new auth state
  }

  return (
    <main className="login-root">
      <div className="login-card">
        <div className="login-logo">
          <Image
            src="/Peak Logo Icon.png"
            alt="Peak Marketing"
            width={64}
            height={64}
            priority
          />
        </div>

        <h1 className="login-title">Welcome back</h1>
        <p className="login-subtitle">Sign in to Peak Portal</p>

        <form onSubmit={onSubmit} className="login-form">
          <label>
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>

          <label>
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>

          <button type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>

          {error && <div className="login-error">{error}</div>}
        </form>
      </div>

      {/* Scoped styles */}
      <style jsx>{`
        .login-root {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: radial-gradient(
              1200px 600px at 10% 10%,
              color-mix(in srgb, var(--accent) 8%, transparent),
              transparent
            ),
            radial-gradient(
              800px 400px at 90% 90%,
              color-mix(in srgb, var(--accent) 6%, transparent),
              transparent
            ),
            #0b0f14;
        }

        .login-card {
          width: 100%;
          max-width: 420px;
          background: linear-gradient(
            180deg,
            rgba(255, 255, 255, 0.06),
            rgba(255, 255, 255, 0.02)
          );
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 16px;
          padding: 36px 32px 40px;
          box-shadow:
            0 20px 40px rgba(0, 0, 0, 0.45),
            inset 0 1px 0 rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
        }

        .login-logo {
          display: flex;
          justify-content: center;
          margin-bottom: 20px;
        }

        .login-title {
          text-align: center;
          font-size: 1.6rem;
          font-weight: 700;
          color: #fff;
          margin: 0;
        }

        .login-subtitle {
          text-align: center;
          font-size: 0.95rem;
          color: rgba(255, 255, 255, 0.65);
          margin: 6px 0 28px;
        }

        .login-form {
          display: grid;
          gap: 18px;
        }

        label {
          display: grid;
          gap: 6px;
        }

        label span {
          font-size: 0.75rem;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.6);
        }

        input {
          width: 100%;
          padding: 12px 14px;
          border-radius: 10px;
          background: rgba(0, 0, 0, 0.4);
          border: 1px solid rgba(255, 255, 255, 0.15);
          color: #fff;
          outline: none;
          font-size: 0.95rem;
          transition: border-color 0.15s, box-shadow 0.15s;
        }

        input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 25%, transparent);
        }

        button {
          margin-top: 6px;
          padding: 12px 16px;
          border-radius: 10px;
          font-weight: 600;
          font-size: 0.95rem;
          color: #fff;
          background: linear-gradient(
            180deg,
            color-mix(in srgb, var(--accent) 85%, white),
            var(--accent)
          );
          border: none;
          cursor: pointer;
          transition: transform 0.05s ease, box-shadow 0.15s ease;
          box-shadow:
            0 8px 20px rgb(from var(--accent) r g b / 35%),
            inset 0 1px 0 rgb(255 255 255 / 35%);
        }

        button:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow:
            0 12px 28px rgb(from var(--accent) r g b / 45%),
            inset 0 1px 0 rgb(255 255 255 / 45%);
        }

        button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .login-error {
          margin-top: 6px;
          font-size: 0.85rem;
          color: #ff6b6b;
          text-align: center;
        }
      `}</style>
    </main>
  );
}