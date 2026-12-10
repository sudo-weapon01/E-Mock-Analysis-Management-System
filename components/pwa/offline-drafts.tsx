"use client";

import { useEffect, useState } from "react";
import { CloudOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

const PREFIX = "emock:pending:";

interface DraftSummary {
  sheets: number;
  marks: number;
}

/** Reads the offline score queue written by the results grid. */
export function OfflineDrafts() {
  const [summary, setSummary] = useState<DraftSummary | null>(null);
  const [online, setOnline] = useState(true);
  const [retrying, setRetrying] = useState(false);

  function read() {
    let sheets = 0;
    let marks = 0;
    try {
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (!key?.startsWith(PREFIX)) continue;
        const parsed = JSON.parse(localStorage.getItem(key) ?? "{}") as {
          scores?: Record<string, number | string>;
        };
        const entries = Object.keys(parsed.scores ?? {}).length;
        if (entries > 0) {
          sheets += 1;
          marks += entries;
        }
      }
    } catch {
      // Ignore unreadable drafts — this page must always render offline.
    }
    setSummary({ sheets, marks });
  }

  useEffect(() => {
    read();
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-4 text-left">
      <p className="flex items-center gap-2 text-sm font-medium">
        <CloudOff className="h-4 w-4 text-primary" aria-hidden />
        Saved on this device
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {summary === null
          ? "Checking the local queue…"
          : summary.marks === 0
            ? "No marks waiting — everything you entered has been saved to the server."
            : `${summary.marks} mark${summary.marks === 1 ? "" : "s"} across ${summary.sheets} sheet${
                summary.sheets === 1 ? "" : "s"
              } are queued locally. They upload automatically the moment you reconnect, as long as this tab or app stays open.`}
      </p>
      <Button
        className="mt-3"
        variant={online ? "default" : "outline"}
        disabled={retrying}
        onClick={() => {
          setRetrying(true);
          read();
          window.location.assign("/dashboard");
        }}
      >
        <RefreshCw className={retrying ? "h-4 w-4 animate-spin" : "h-4 w-4"} aria-hidden />
        {online ? "Back to the dashboard" : "Try again"}
      </Button>
    </div>
  );
}
