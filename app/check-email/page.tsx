import { Suspense } from "react";

function CheckEmailContent({ searchParams }: { searchParams: { email?: string } }) {
  const email = searchParams.email || "";

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        style={{
          maxWidth: 500,
          width: "100%",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 64, marginBottom: 24 }}>📧</div>

        <h1 style={{ marginBottom: 12 }}>Check Your Email</h1>

        <p style={{ fontSize: 16, marginBottom: 24, opacity: 0.8 }}>
          We've sent a secure link to:
        </p>

        <div
          style={{
            padding: 16,
            background: "rgba(255,255,255,0.05)",
            borderRadius: 12,
            marginBottom: 32,
          }}
        >
          <strong style={{ fontSize: 18 }}>{email}</strong>
        </div>

        <div
          style={{
            padding: 24,
            background: "rgba(79, 158, 255, 0.1)",
            border: "1px solid rgba(79, 158, 255, 0.3)",
            borderRadius: 12,
            textAlign: "left",
            marginBottom: 24,
          }}
        >
          <h3 style={{ marginTop: 0, marginBottom: 12 }}>Next Steps:</h3>
          <ol style={{ marginBottom: 0, paddingLeft: 20 }}>
            <li style={{ marginBottom: 8 }}>Open your email inbox</li>
            <li style={{ marginBottom: 8 }}>
              Look for "Set your password" from our team
            </li>
            <li style={{ marginBottom: 8 }}>Click the secure link</li>
            <li>Create your password and access your dashboard</li>
          </ol>
        </div>

        <p className="muted" style={{ fontSize: 14 }}>
          Didn't receive the email? Check your spam folder or{" "}
          <a href="mailto:support@youragency.com" style={{ color: "var(--primary)" }}>
            contact support
          </a>
        </p>
      </div>
    </div>
  );
}

export default async function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CheckEmailContent searchParams={await searchParams} />
    </Suspense>
  );
}