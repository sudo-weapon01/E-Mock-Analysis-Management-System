import type { MetadataRoute } from "next";

/**
 * Web app manifest — the web equivalent of the "installable desktop app" the
 * flyer promises: schools can install E-Mock Analysis to their home screen or
 * desktop and open it like a native window.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "E-Mock Analysis & Report Card Management System",
    short_name: "E-Mock",
    description:
      "Mock, SBA and report card analysis for Ghanaian JHS schools — automatic computation, rankings, report cards and performance analytics.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#1E3A8A",
    theme_color: "#1E3A8A",
    orientation: "any",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Enter scores", url: "/results" },
      { name: "Report cards", url: "/report-cards" },
      { name: "Students", url: "/students" },
    ],
  };
}
