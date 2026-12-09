"use client";

import { useState, type ReactNode } from "react";
import { Download, Printer, FileText, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dots } from "@/components/ui/loading";
import { toast } from "sonner";

/**
 * Client-side CSV export. Runs entirely in the browser (no server round-trip),
 * shows a spinner while the file is generated and a checkmark when it lands —
 * so exports feel instant and give clear feedback.
 */
export function ExportCsvButton({
  rows,
  filename,
  label = "Export CSV",
}: {
  rows: (string | number | null)[][];
  filename: string;
  label?: string;
}) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");

  async function handleExport() {
    setState("busy");
    // let the spinner paint before the (synchronous) serialisation
    await new Promise((resolve) => setTimeout(resolve, 260));

    const csv = rows
      .map((row) =>
        row
          .map((cell) => {
            const text = cell === null || cell === undefined ? "" : String(cell);
            return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
          })
          .join(","),
      )
      .join("\n");

    const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setState("done");
    toast.success("Export ready", { description: `${filename} downloaded.` });
    setTimeout(() => setState("idle"), 1800);
  }

  return (
    <Button variant="outline" size="sm" onClick={handleExport} disabled={state === "busy"} className="sheen bg-white/10 text-white hover:bg-white/20 border-white/30">
      {state === "busy" ? (
        <>
          <Dots /> Preparing…
        </>
      ) : state === "done" ? (
        <>
          <Check className="h-4 w-4" /> Downloaded
        </>
      ) : (
        <>
          <Download className="h-4 w-4" /> {label}
        </>
      )}
    </Button>
  );
}

/** Opens the browser print dialog (report cards / broadsheet use @media print). */
export function PrintButton({ label = "Print", icon }: { label?: string; icon?: ReactNode }) {
  const [busy, setBusy] = useState(false);

  return (
    <Button
      variant="outline"
      size="sm"
      className="sheen bg-white/10 text-white hover:bg-white/20 border-white/30"
      onClick={() => {
        setBusy(true);
        setTimeout(() => {
          window.print();
          setBusy(false);
        }, 120);
      }}
      disabled={busy}
    >
      {icon ?? <Printer className="h-4 w-4" />} {busy ? "Opening…" : label}
    </Button>
  );
}

/** Download the current view as a .doc-compatible HTML file (editable report). */
export function ExportDocButton({
  html,
  filename,
  label = "Export Word",
}: {
  html: string;
  filename: string;
  label?: string;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="sheen bg-white/10 text-white hover:bg-white/20 border-white/30"
      onClick={() => {
        const blob = new Blob([html], { type: "application/msword" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      }}
    >
      <FileText className="h-4 w-4" /> {label}
    </Button>
  );
}
