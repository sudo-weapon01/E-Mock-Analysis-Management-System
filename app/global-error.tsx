"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#1E3A8A",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: 520,
            background: "#fff",
            borderRadius: 24,
            padding: 32,
            boxShadow: "0 24px 60px rgba(0,0,0,.35)",
          }}
        >
          <p style={{ margin: 0, fontSize: 12, letterSpacing: 1, color: "#1E3A8A", fontWeight: 700 }}>
            E-MOCK ANALYSIS
          </p>
          <h1 style={{ margin: "12px 0 8px", fontSize: 24, color: "#0f172a" }}>
            The app could not start this screen
          </h1>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "#475569" }}>
            An unexpected error stopped the page from rendering. Reload to try again — your saved marks
            stay on this device.
          </p>
          {error.digest ? (
            <p style={{ margin: "12px 0 0", fontSize: 12, color: "#64748b" }}>
              Reference: {error.digest}
            </p>
          ) : null}
          <button
            onClick={reset}
            style={{
              marginTop: 20,
              background: "#1E3A8A",
              color: "#fff",
              border: 0,
              borderRadius: 12,
              padding: "10px 18px",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload the page
          </button>
        </div>
      </body>
    </html>
  );
}
