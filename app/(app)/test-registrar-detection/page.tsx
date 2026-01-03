// 🚀 COPY-PASTE READY: Test page for immediate testing
// Save as: app/test-registrar-detection/page.tsx

"use client";

import * as React from "react";

// Inline detection function (no dependencies needed for quick test)
async function detectRegistrarSimple(domain: string) {
  try {
    // Clean domain
    const cleanDomain = domain
      .toLowerCase()
      .trim()
      .replace(/^https?:\/\//i, "")
      .split("/")[0];

    // DNS-over-HTTPS query
    const response = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(cleanDomain)}&type=NS`,
      { headers: { Accept: "application/dns-json" } }
    );

    if (!response.ok) throw new Error("DNS lookup failed");

    const data = await response.json();
    // Remove trailing dots from nameservers
    const nameServers = data.Answer?.map((a: any) => 
      a.data.toLowerCase().replace(/\.$/, '')
    ) || [];

    // Pattern matching (updated to handle both godaddy.com and cns1.godaddy.com)
    const patterns: Record<string, RegExp> = {
      GoDaddy: /(domaincontrol|godaddy)\.com$/i,
      Namecheap: /registrar-servers\.com$/i,
      "Google Domains": /googledomains\.com$/i,
      Cloudflare: /cloudflare\.com$/i,
      "Network Solutions": /worldnic\.com$/i,
      Hover: /hover\.com$/i,
      Bluehost: /bluehost\.com$/i,
      "AWS Route 53": /awsdns-.*\.(com|org|net|co\.uk)$/i,
      Squarespace: /squarespace\.com$/i,
      Wix: /wixdns\.net$/i,
      Akamai: /akam\.net$/i,
    };

    for (const [registrar, pattern] of Object.entries(patterns)) {
      if (nameServers.some((ns: string) => pattern.test(ns))) {
        return {
          registrar,
          confidence: "high",
          nameServers,
          detected: true,
        };
      }
    }

    return {
      registrar: "Unknown",
      confidence: "low",
      nameServers,
      detected: true,
    };
  } catch (error: any) {
    return {
      registrar: "Error",
      confidence: "low",
      error: error.message,
      detected: false,
    };
  }
}

export default function TestRegistrarDetection() {
  const [domain, setDomain] = React.useState("");
  const [result, setResult] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleDetect() {
    setLoading(true);
    const detected = await detectRegistrarSimple(domain);
    setResult(detected);
    setLoading(false);
  }

  const testDomains = [
    { domain: "godaddy.com", expected: "GoDaddy" },
    { domain: "namecheap.com", expected: "Namecheap" },
    { domain: "cloudflare.com", expected: "Cloudflare" },
    { domain: "google.com", expected: "Google" },
    { domain: "github.com", expected: "AWS Route 53" },
  ];

  return (
    <div style={{ padding: 40, maxWidth: 800, margin: "0 auto", fontFamily: "system-ui" }}>
      <h1 style={{ marginBottom: 8 }}>🔍 Registrar Detection Test</h1>
      <p style={{ opacity: 0.7, marginBottom: 32 }}>
        Test the auto-detection before integrating into your app
      </p>

      {/* Input */}
      <div style={{ marginBottom: 24 }}>
        <label style={{ display: "block", fontWeight: 600, marginBottom: 8 }}>
          Enter a domain:
        </label>
        <div style={{ display: "flex", gap: 12 }}>
          <input
            type="text"
            placeholder="example.com"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleDetect()}
            style={{
              flex: 1,
              padding: 12,
              fontSize: 16,
              border: "1px solid #ddd",
              borderRadius: 8,
            }}
          />
          <button
            onClick={handleDetect}
            disabled={!domain || loading}
            style={{
              padding: "12px 24px",
              fontSize: 16,
              background: loading ? "#ccc" : "#0070f3",
              color: "white",
              border: "none",
              borderRadius: 8,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Detecting..." : "Detect"}
          </button>
        </div>
      </div>

      {/* Quick Test Buttons */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontWeight: 600, marginBottom: 12 }}>Quick tests:</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {testDomains.map(({ domain: testDomain, expected }) => (
            <button
              key={testDomain}
              onClick={() => {
                setDomain(testDomain);
                setTimeout(() => handleDetect(), 100);
              }}
              style={{
                padding: "8px 16px",
                background: "#f5f5f5",
                border: "1px solid #ddd",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              {testDomain} → {expected}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {result && (
        <div
          style={{
            padding: 24,
            background: result.detected ? "#f0f9ff" : "#fff5f5",
            border: `2px solid ${result.detected ? "#0070f3" : "#ef4444"}`,
            borderRadius: 12,
          }}
        >
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 14, opacity: 0.7, marginBottom: 4 }}>
              Registrar
            </div>
            <div style={{ fontSize: 24, fontWeight: 700 }}>
              {result.registrar}
              {result.registrar !== "Unknown" && result.registrar !== "Error" && " ✓"}
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 14, opacity: 0.7, marginBottom: 4 }}>
              Confidence
            </div>
            <div style={{ fontSize: 18 }}>
              {result.confidence}
              {result.confidence === "high" && " 🎯"}
              {result.confidence === "medium" && " ⚠️"}
              {result.confidence === "low" && " ❓"}
            </div>
          </div>

          {result.nameServers && result.nameServers.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 14, opacity: 0.7, marginBottom: 8 }}>
                Nameservers
              </div>
              <div
                style={{
                  background: "white",
                  padding: 12,
                  borderRadius: 6,
                  fontSize: 13,
                  fontFamily: "monospace",
                }}
              >
                {result.nameServers.map((ns: string, i: number) => (
                  <div key={i} style={{ marginBottom: 4 }}>
                    {ns}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.error && (
            <div
              style={{
                padding: 12,
                background: "#fee",
                borderRadius: 6,
                color: "#c00",
                fontSize: 14,
              }}
            >
              Error: {result.error}
            </div>
          )}

          <details style={{ marginTop: 16 }}>
            <summary
              style={{ cursor: "pointer", fontSize: 14, opacity: 0.7 }}
            >
              Raw JSON
            </summary>
            <pre
              style={{
                marginTop: 12,
                padding: 12,
                background: "white",
                borderRadius: 6,
                fontSize: 12,
                overflow: "auto",
              }}
            >
              {JSON.stringify(result, null, 2)}
            </pre>
          </details>
        </div>
      )}

      {/* Status Guide */}
      <div
        style={{
          marginTop: 32,
          padding: 20,
          background: "#f9fafb",
          borderRadius: 12,
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 12 }}>
          ✅ What to expect:
        </div>
        <ul style={{ fontSize: 14, lineHeight: 1.8 }}>
          <li>
            <strong>GoDaddy, Namecheap, Cloudflare:</strong> Should detect with
            "high" confidence
          </li>
          <li>
            <strong>Unknown:</strong> Registrar not in our pattern list (can be
            added)
          </li>
          <li>
            <strong>Error:</strong> Network issue or invalid domain
          </li>
        </ul>
      </div>

      {/* Next Steps */}
      {result && result.detected && (
        <div
          style={{
            marginTop: 24,
            padding: 20,
            background: "#ecfdf5",
            border: "2px solid #10b981",
            borderRadius: 12,
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 12 }}>
            🎉 Detection is working! Next steps:
          </div>
          <ol style={{ fontSize: 14, lineHeight: 1.8 }}>
            <li>Run the database migration (add_registrar_fields.sql)</li>
            <li>Add the API routes from the provided files</li>
            <li>
              Integrate detection into your company creation flow
            </li>
            <li>Add the DnsAccessOnboarding component to your onboarding page</li>
          </ol>
        </div>
      )}
    </div>
  );
}