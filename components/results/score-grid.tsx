"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, CloudOff, Save, Undo2, Zap, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner, Dots } from "@/components/ui/loading";
import { computeTotal, gradeFor, DEFAULT_GRADE_SCALE } from "@/lib/computation/engine";
import { saveScores } from "@/lib/computation/actions";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface GridStudent {
  id: string;
  code: string;
  name: string;
}

export interface GridEntry {
  classScore: number | null;
  examScore: number | null;
  isAbsent: boolean;
}

/**
 * Live score-entry grid.
 *
 * - Totals, grades and remarks recalculate as you type (no server round-trip).
 * - Edits are staged locally and auto-saved after a short idle period; the
 *   header shows an animated save indicator (typing → saving → saved).
 * - Absent toggles wipe and lock the row.
 */

/**
 * Offline draft queue (Section: "offline software").
 *
 * When a save fails because the device is offline the staged marks are kept in
 * localStorage under a key unique to this sheet, the grid shows
 * "Offline: n pending", and the queue is flushed automatically as soon as the
 * browser reports it is back online. Drafts never leave the device.
 */
function draftKey(schoolId: string, assessmentId: string, classId: string, subjectId: string) {
  return `emock:pending:${schoolId}:${assessmentId}:${classId}:${subjectId}`;
}

function readDraft(key: string): Record<string, GridEntry> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, GridEntry>) : {};
  } catch {
    return {};
  }
}

function writeDraft(key: string, entries: Record<string, GridEntry>, ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    const current = readDraft(key);
    for (const id of ids) if (entries[id]) current[id] = entries[id];
    window.localStorage.setItem(key, JSON.stringify(current));
  } catch {
    // Storage full or blocked (private mode) — saving still works when online.
  }
}

function clearDraft(key: string, ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    const current = readDraft(key);
    for (const id of ids) delete current[id];
    if (Object.keys(current).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export function ScoreGrid({
  students,
  studentIds,
  classId,
  subjectId,
  assessmentId,
  schoolId,
  demo,
  classWeight,
  examWeight,
  initial,
  locked,
}: {
  students: GridStudent[];
  studentIds: Record<string, string>;
  classId: string;
  subjectId: string;
  assessmentId: string;
  schoolId: string;
  demo: boolean;
  classWeight: number;
  examWeight: number;
  initial: Record<string, GridEntry>;
  locked: boolean;
}) {
  const [entries, setEntries] = useState<Record<string, GridEntry>>(() => {
    const base: Record<string, GridEntry> = {};
    for (const student of students) {
      base[student.id] = initial[student.id] ?? { classScore: null, examScore: null, isAbsent: false };
    }
    return base;
  });

  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<"idle" | "dirty" | "saving" | "saved" | "error" | "offline">(
    "idle",
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef<Set<string>>(new Set());
  const storageKey = draftKey(schoolId, assessmentId, classId, subjectId);

  // Restore any marks that could not be saved while the device was offline.
  useEffect(() => {
    const saved = readDraft(storageKey);
    const ids = Object.keys(saved);
    if (ids.length === 0) return;
    setEntries((prev) => {
      const next = { ...prev };
      for (const id of ids) if (next[id]) next[id] = saved[id];
      return next;
    });
    setPendingCount(ids.length);
    setStatus("offline");
  }, [storageKey]);

  const computed = useMemo(() => {
    const totals = students.map((s) => {
      const entry = entries[s.id];
      if (!entry || entry.isAbsent) return null;
      return computeTotal(entry.classScore, entry.examScore, classWeight, examWeight);
    });

    const ranked = totals
      .map((t, i) => ({ t, i }))
      .filter((x): x is { t: number; i: number } => x.t !== null)
      .sort((a, b) => b.t - a.t);

    const positions: (number | null)[] = totals.map(() => null);
    let lastTotal: number | null = null;
    let lastPos = 0;
    ranked.forEach((item, index) => {
      const pos = item.t === lastTotal ? lastPos : index + 1;
      lastTotal = item.t;
      lastPos = pos;
      positions[item.i] = pos;
    });

    return totals.map((total, i) => {
      const band = gradeFor(total, DEFAULT_GRADE_SCALE);
      return { total, position: positions[i], band };
    });
  }, [entries, students, classWeight, examWeight]);

  const persist = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return;
      setStatus("saving");

      const payload = {
        schoolId,
        classId,
        scores: ids.map((studentId) => {
          const entry = entries[studentId];
          return {
            studentId: studentIds[studentId],
            subjectId,
            assessmentId,
            classScore: entry?.classScore ?? null,
            examScore: entry?.examScore ?? null,
            isAbsent: entry?.isAbsent ?? false,
          };
        }),
      };

      if (demo) {
        // Demo mode: simulate the round-trip so the progress animation is visible.
        await new Promise((resolve) => setTimeout(resolve, 900));
        dirtyRef.current = new Set();
        setDirty(new Set());
        setStatus("saved");
        setLastSaved(new Date());
        toast.success("Scores saved", {
          description: `${ids.length} record${ids.length === 1 ? "" : "s"} recomputed. (Demo mode — nothing was written to a database.)`,
        });
        return;
      }

      const result = await saveScores(payload);
      if (!result.ok) {
        const offline = typeof navigator !== "undefined" && navigator.onLine === false;
        if (offline) {
          writeDraft(storageKey, entries, ids);
          setPendingCount((count) => count + ids.length);
          setStatus("offline");
          toast.warning("Saved on this device", {
            description: `${ids.length} mark(s) will sync automatically when you are back online.`,
          });
        } else {
          setStatus("error");
          toast.error("Could not save", { description: result.error ?? "Unknown error." });
        }
        return;
      }

      clearDraft(storageKey, ids);
      setPendingCount(0);
      dirtyRef.current = new Set();
      setDirty(new Set());
      setStatus("saved");
      setLastSaved(new Date());
      toast.success("Scores saved", {
        description: `${result.saved} record${result.saved === 1 ? "" : "s"} recomputed with grades and positions.`,
      });
    },
    [assessmentId, classId, demo, entries, schoolId, storageKey, studentIds, subjectId],
  );

  // Debounced auto-save
  useEffect(() => {
    if (!dirtyRef.current.size) return;
    if (timer.current) clearTimeout(timer.current);
    setStatus("dirty");
    timer.current = setTimeout(() => {
      void persist(Array.from(dirtyRef.current));
    }, 1500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [entries, persist]);

  // Flush the offline queue as soon as connectivity returns.
  useEffect(() => {
    function flush() {
      const saved = readDraft(storageKey);
      const ids = Object.keys(saved);
      if (ids.length === 0) return;
      dirtyRef.current = new Set(ids);
      setDirty(new Set(ids));
      setStatus("dirty");
      void persist(ids);
    }
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [persist, storageKey]);

  function update(studentId: string, patch: Partial<GridEntry>) {
    if (locked) {
      toast.error("Sheet locked", { description: "Approved sheets cannot be edited." });
      return;
    }
    setEntries((prev) => ({ ...prev, [studentId]: { ...prev[studentId], ...patch } }));
    dirtyRef.current.add(studentId);
    setDirty(new Set(dirtyRef.current));
  }

  const filled = students.filter((s) => {
    const e = entries[s.id];
    return e && (e.isAbsent || (e.classScore !== null && e.examScore !== null));
  }).length;

  return (
    <div className="space-y-4">
      {/* Sticky status bar */}
      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card/95 px-4 py-2.5 shadow-soft backdrop-blur">
        <div className="flex items-center gap-3 text-sm">
          <StatusPill
            status={status}
            lastSaved={lastSaved}
            dirtyCount={dirty.size}
            pendingCount={pendingCount}
          />
          <span className="text-muted-foreground">
            {filled}/{students.length} complete
          </span>
          <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-muted sm:block">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500"
              style={{ width: `${students.length ? (filled / students.length) * 100 : 0}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              dirtyRef.current = new Set();
              setDirty(new Set());
              setStatus("idle");
              setEntries((prev) => {
                const next: Record<string, GridEntry> = {};
                for (const student of students) {
                  next[student.id] =
                    initial[student.id] ?? { classScore: null, examScore: null, isAbsent: false };
                }
                void prev;
                return next;
              });
              toast.info("Changes discarded");
            }}
            disabled={status === "saving" || !dirty.size}
          >
            <Undo2 className="h-4 w-4" /> Discard
          </Button>
          <Button
            size="sm"
            onClick={() => void persist(Array.from(dirtyRef.current))}
            disabled={status === "saving" || !dirty.size}
            className="relative overflow-hidden"
          >
            {status === "saving" ? (
              <>
                <Spinner /> Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> Save now
              </>
            )}
          </Button>
        </div>
      </div>

      {demo ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200 animate-fade-in">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Demo grid.</strong> Totals, grades and positions recompute live, but saving is
            simulated — connect Supabase and import students to persist real marks.
          </span>
        </div>
      ) : null}

      {locked ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300/60 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <Check className="h-4 w-4" /> This sheet has been approved and is locked. Ask the head
          teacher to return it for editing.
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-2.5 text-left font-medium">#</th>
              <th className="px-3 py-2.5 text-left font-medium">Student</th>
              <th className="w-28 px-2 py-2.5 text-center font-medium">
                Class ({classWeight}%)
              </th>
              <th className="w-28 px-2 py-2.5 text-center font-medium">Exam ({examWeight}%)</th>
              <th className="w-24 px-2 py-2.5 text-center font-medium">Total</th>
              <th className="w-20 px-2 py-2.5 text-center font-medium">Grade</th>
              <th className="w-20 px-2 py-2.5 text-center font-medium">Pos.</th>
              <th className="w-20 px-2 py-2.5 text-center font-medium">Absent</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student, index) => {
              const entry = entries[student.id] ?? { classScore: null, examScore: null, isAbsent: false };
              const result = computed[index];
              const isDirty = dirty.has(student.id);

              return (
                <tr
                  key={student.id}
                  className={cn(
                    "border-t transition-colors",
                    isDirty && "bg-amber-50/70 dark:bg-amber-950/20",
                    entry.isAbsent && "bg-muted/40 text-muted-foreground",
                  )}
                >
                  <td className="px-3 py-1.5 text-xs text-muted-foreground">{index + 1}</td>
                  <td className="px-3 py-1.5">
                    <p className="font-medium leading-tight">{student.name}</p>
                    <p className="text-[11px] text-muted-foreground">{student.code}</p>
                  </td>
                  <td className="px-2 py-1.5">
                    <NumericCell
                      value={entry.classScore}
                      disabled={entry.isAbsent || locked}
                      onChange={(v) => update(student.id, { classScore: v })}
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <NumericCell
                      value={entry.examScore}
                      disabled={entry.isAbsent || locked}
                      onChange={(v) => update(student.id, { examScore: v })}
                    />
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <span
                      className={cn(
                        "inline-block min-w-[52px] rounded-md px-2 py-1 text-sm font-bold tabular-nums transition-all",
                        result.total === null
                          ? "text-muted-foreground"
                          : "bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm",
                      )}
                      style={
                        result.total !== null
                          ? { animation: "em-pop .3s ease" }
                          : undefined
                      }
                      key={`${student.id}-${result.total}`}
                    >
                      {result.total === null ? "—" : result.total.toFixed(1)}
                    </span>
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    {result.band ? (
                      <span
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{
                          background: ["#059669", "#10b981", "#22c55e", "#84cc16", "#eab308", "#f59e0b", "#f97316", "#ef4444", "#b91c1c"][result.band.grade - 1],
                        }}
                        title={result.band.remark}
                      >
                        {result.band.grade}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-center text-xs font-semibold tabular-nums">
                    {result.position ?? "—"}
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <input
                      type="checkbox"
                      aria-label={`Mark ${student.name} absent`}
                      checked={entry.isAbsent}
                      disabled={locked}
                      onChange={(e) =>
                        update(student.id, {
                          isAbsent: e.target.checked,
                          classScore: e.target.checked ? null : entry.classScore,
                          examScore: e.target.checked ? null : entry.examScore,
                        })
                      }
                      className="h-4 w-4 cursor-pointer rounded border-input accent-destructive"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">
        <Zap className="mr-1 inline h-3 w-3" />
        Totals = class score × {classWeight}% + exam score × {examWeight}%. Grades follow your
        school&apos;s grading scale. Everything recalculates as you type.
      </p>
    </div>
  );
}

function NumericCell({
  value,
  onChange,
  disabled,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  disabled: boolean;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));

  useEffect(() => {
    setText(value === null ? "" : String(value));
  }, [value]);

  return (
    <input
      inputMode="decimal"
      value={text}
      disabled={disabled}
      onChange={(e) => {
        const next = e.target.value;
        if (!/^\d{0,3}(\.\d{0,2})?$/.test(next)) return;
        setText(next);
        onChange(next.trim() === "" ? null : Math.max(0, Math.min(100, Number(next))));
      }}
      onBlur={() => {
        if (text.trim() === "") onChange(null);
      }}
      placeholder="—"
      className={cn(
        "h-9 w-full rounded-lg border border-input bg-background px-2 text-center text-sm tabular-nums",
        "transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/40",
        "disabled:cursor-not-allowed disabled:bg-muted/60 disabled:text-muted-foreground",
      )}
    />
  );
}

function StatusPill({
  status,
  lastSaved,
  dirtyCount,
  pendingCount,
}: {
  status: "idle" | "dirty" | "saving" | "saved" | "error" | "offline";
  lastSaved: Date | null;
  dirtyCount: number;
  pendingCount: number;
}) {
  if (status === "offline") {
    return (
      <Badge variant="warning" className="gap-1">
        <CloudOff className="h-3 w-3" /> Offline: {pendingCount || dirtyCount} pending
      </Badge>
    );
  }
  if (status === "saving") {
    return (
      <Badge variant="info" className="gap-1.5">
        <Spinner size={12} /> Saving
        <Dots />
      </Badge>
    );
  }
  if (status === "dirty") {
    return (
      <Badge variant="warning" className="gap-1.5">
        {dirtyCount} unsaved
      </Badge>
    );
  }
  if (status === "saved") {
    return (
      <Badge variant="success" className="gap-1 animate-pop">
        <Check className="h-3 w-3" /> Saved
      </Badge>
    );
  }
  if (status === "error") {
    return (
      <Badge variant="destructive" className="gap-1">
        <CloudOff className="h-3 w-3" /> Not saved
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="gap-1">
      {lastSaved ? `Saved ${lastSaved.toLocaleTimeString("en-GB")}` : "Ready"}
    </Badge>
  );
}
