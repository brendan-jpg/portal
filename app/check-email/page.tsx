// app/check-email/page.tsx
"use client";

import Image from "next/image";
import { use } from "react";

export default function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const params = use(searchParams);
  const email = params.email || "";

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

        <div className="email-icon">📧</div>

        <h1 className="login-title">Check Your Email</h1>
        <p className="login-subtitle">We've sent a secure link to set your password</p>

        {email && (
          <div className="email-display">
            <strong>{email}</strong>
          </div>
        )}

        <div className="steps-container">
          <h3 className="steps-title">Next Steps:</h3>
          <ol className="steps-list">
            <li>Open your email inbox</li>
            <li>Look for "Set your password" from Peak Marketing</li>
            <li>Click the secure link</li>
            <li>Create your password and access your dashboard</li>
          </ol>
        </div>

        <div className="help-text">
          Didn't receive the email? Check your spam folder or{" "}
          <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@yourdomain.com'}`}>
            contact support
          </a>
        </div>
      </div>

      {/* Scoped styles - matching login page exactly */}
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
          max-width: 500px;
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

        .email-icon {
          text-align: center;
          font-size: 48px;
          margin-bottom: 16px;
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
          margin: 6px 0 24px;
        }

        .email-display {
          text-align: center;
          padding: 14px 20px;
          background: rgba(0, 0, 0, 0.4);
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 10px;
          margin-bottom: 28px;
        }

        .email-display strong {
          color: var(--accent);
          font-size: 1rem;
          font-weight: 600;
        }

        .steps-container {
          padding: 24px 20px;
          background: color-mix(in srgb, var(--accent) 8%, transparent);
          border: 1px solid color-mix(in srgb, var(--accent) 25%, transparent);
          border-radius: 12px;
          margin-bottom: 24px;
        }

        .steps-title {
          margin: 0 0 14px 0;
          font-size: 0.95rem;
          font-weight: 600;
          color: #fff;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }

        .steps-list {
          margin: 0;
          padding-left: 20px;
          color: rgba(255, 255, 255, 0.85);
          line-height: 1.7;
        }

        .steps-list li {
          margin-bottom: 8px;
          font-size: 0.9rem;
        }

        .steps-list li:last-child {
          margin-bottom: 0;
        }

        .help-text {
          text-align: center;
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.6);
          line-height: 1.5;
        }

        .help-text a {
          color: var(--accent);
          text-decoration: none;
          font-weight: 500;
          transition: opacity 0.15s;
        }

        .help-text a:hover {
          opacity: 0.8;
          text-decoration: underline;
        }
      `}</style>
    </main>
  );
}