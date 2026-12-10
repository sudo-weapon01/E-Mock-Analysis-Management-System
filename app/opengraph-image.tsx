import { ImageResponse } from "next/og";

/**
 * 1200 × 630 social card, generated at build time (no external assets, so it
 * renders in any environment, including one with no network access).
 */
export const alt =
  "E-Mock Analysis — SBA, Mock & Report Card Analysis for Ghanaian Schools";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#0B1220",
          backgroundImage:
            "radial-gradient(900px 500px at 85% 0%, rgba(37,99,235,0.55), transparent 60%), radial-gradient(700px 450px at 0% 100%, rgba(124,58,237,0.45), transparent 60%)",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 18,
              backgroundColor: "#FACC15",
              color: "#0B1220",
              fontSize: 34,
              fontWeight: 800,
            }}
          >
            E
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 30, fontWeight: 700 }}>E-Mock Analysis</span>
            <span style={{ fontSize: 18, color: "rgba(248,250,252,0.7)" }}>
              Report Card Management System
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <span
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
              maxWidth: 940,
            }}
          >
            SBA, mock and report card analysis for Ghanaian schools
          </span>
          <span style={{ fontSize: 28, color: "rgba(248,250,252,0.78)", maxWidth: 900 }}>
            Automatic computation · Broadsheets · BECE-style report cards · Rankings
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: 999,
              backgroundColor: "rgba(250,204,21,0.16)",
              border: "1px solid rgba(250,204,21,0.45)",
              color: "#FDE68A",
              fontSize: 22,
              fontWeight: 600,
            }}
          >
            Lifetime licence — no renewal
          </span>
          <span style={{ fontSize: 22, color: "rgba(248,250,252,0.7)" }}>
            Better analysis, brighter future.
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
