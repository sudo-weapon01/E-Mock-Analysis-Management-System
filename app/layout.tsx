import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { PreviewBanner } from "@/components/demo/preview-banner";
import { ServiceWorkerRegister } from "@/components/pwa/sw-register";
import "./globals.css";

const inter = localFont({
  src: [
    { path: "./fonts/inter-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/inter-latin-ext-wght-normal.woff2", weight: "100 900", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const DESCRIPTION =
  "Automatic result computation, broadsheets, BECE-style report cards, rankings and predictive analytics for Ghanaian Basic/JHS schools. Better analysis, brighter future.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "E-Mock Analysis — SBA, Mock & Report Card Analysis for Ghanaian Schools",
    template: "%s | E-Mock Analysis",
  },
  description: DESCRIPTION,
  applicationName: "E-Mock Analysis",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/favicon.ico",
  },
  openGraph: {
    type: "website",
    siteName: "E-Mock Analysis",
    title: "E-Mock Analysis — SBA, Mock & Report Card Analysis for Ghanaian Schools",
    description: DESCRIPTION,
    url: SITE_URL,
    locale: "en_GH",
  },
  twitter: {
    card: "summary_large_image",
    title: "E-Mock Analysis — SBA, Mock & Report Card Analysis for Ghanaian Schools",
    description: DESCRIPTION,
  },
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
  // Deliberately no environment gate here: the public pages (landing, sign-in,
  // password reset) work without a database and are exactly what a user needs
  // when the backend is misconfigured. Authenticated layouts render the setup
  // guide themselves when their queries are unavailable.

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          {children}
          <PreviewBanner />
          <ServiceWorkerRegister />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
