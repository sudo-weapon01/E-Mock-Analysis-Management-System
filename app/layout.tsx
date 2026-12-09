import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { EnvSetupError } from "@/components/env-setup-error";
import { getEnvErrors } from "@/lib/env";
import { isPreviewMode } from "@/lib/demo/preview";
import { PreviewBanner } from "@/components/demo/preview-banner";
import "./globals.css";

const inter = localFont({
  src: [
    { path: "./fonts/inter-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/inter-latin-ext-wght-normal.woff2", weight: "100 900", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "E-Mock Analysis & Report Card Management System",
    template: "%s | E-Mock Analysis",
  },
  description:
    "Better Analysis… Brighter Future! The Smart Choice for Efficient Assessment and Performance Management for Ghanaian Basic/JHS schools.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "E-Mock Analysis",
  },
};

export const viewport: Viewport = {
  themeColor: "#1E3A8A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Fail fast with a setup guide instead of a blank page / runtime crash when
  // required environment variables are missing (validated once per request).
  //
  // Exception: in preview mode a database is not expected, so a missing
  // environment must not block the whole app — the demo session cookie handles
  // authentication instead (see lib/demo/preview.ts).
  const envErrors = isPreviewMode() ? [] : getEnvErrors();

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          {envErrors.length > 0 ? <EnvSetupError errors={envErrors} /> : children}
          <PreviewBanner />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
