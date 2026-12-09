"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StudentDialog } from "@/components/students/student-dialog";
import { ImportStudentsDialog } from "@/components/students/import-dialog";
import { deleteStudent, exportStudents } from "@/app/(dashboard)/students/actions";
import type { ClassOption, StudentTableRow } from "@/lib/data/students";

const STATUS_BADGE = {
  ACTIVE: {
    label: "Active",
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  },
  GRADUATED: {
    label: "Graduated",
    className: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-100",
  },
} as const;

export function StudentsView({
  rows,
  classes,
  total,
  page,
  pageCount,
  filters,
  canEdit,
  canDelete,
}: {
  rows: StudentTableRow[];
  classes: ClassOption[];
  total: number;
  page: number;
  pageCount: number;
  filters: { search: string; classId: string; status: string; gender: string };
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(filters.search);
  const [toDelete, setToDelete] = useState<StudentTableRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const activeFilters = useMemo(
    () => [filters.classId, filters.status, filters.gender].filter(Boolean).length,
    [filters],
  );

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    startTransition(() => router.push(`/students?${next.toString()}`, { scroll: false }));
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    setParam("search", search.trim() || null);
  }

  async function handleExport() {
    setExporting(true);
    try {
      const result = await exportStudents({
        search: filters.search,
        classId: filters.classId,
        status: filters.status,
        gender: filters.gender,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      const XLSX = await import("xlsx");
      const sheet = XLSX.utils.json_to_sheet(result.rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, "Students");
      XLSX.writeFile(workbook, `students-${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success(`${result.rows.length} students exported.`);
    } catch {
      toast.error("Export failed. Try again.");
    } finally {
      setExporting(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const result = await deleteStudent(toDelete.id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Student deleted.");
      setToDelete(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={submitSearch} className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name or student ID"
            aria-label="Search students"
            className="pl-9"
          />
        </form>

        <Select
          value={filters.classId || "all"}
          onValueChange={(value) => setParam("class", value === "all" ? null : value)}
        >
          <SelectTrigger className="w-[150px]" aria-label="Filter by class">
            <SelectValue placeholder="All classes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All classes</SelectItem>
            {classes.map((cls) => (
              <SelectItem key={cls.id} value={cls.id}>
                {cls.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.status || "all"}
          onValueChange={(value) => setParam("status", value === "all" ? null : value)}
        >
          <SelectTrigger className="w-[140px]" aria-label="Filter by status">
            <SelectValue placeholder="Any status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any status</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="WITHDRAWN">Withdrawn</SelectItem>
            <SelectItem value="GRADUATED">Graduated</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.gender || "all"}
          onValueChange={(value) => setParam("gender", value === "all" ? null : value)}
        >
          <SelectTrigger className="w-[130px]" aria-label="Filter by gender">
            <SelectValue placeholder="Any gender" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any gender</SelectItem>
            <SelectItem value="M">Boys</SelectItem>
            <SelectItem value="F">Girls</SelectItem>
          </SelectContent>
        </Select>

        {activeFilters > 0 || filters.search ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => startTransition(() => router.push("/students"))}
          >
            Clear
          </Button>
        ) : null}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExport} disabled={exporting || total === 0}>
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Download className="h-4 w-4" aria-hidden />
            )}
            Export
          </Button>
          {canEdit ? <ImportStudentsDialog /> : null}
          {canEdit ? <StudentDialog classes={classes} /> : null}
        </div>
      </div>

      {/* Table */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
        {pending ? (
          <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-primary/20">
            <div className="h-full w-1/3 animate-[em-slide_1s_ease-in-out_infinite] bg-primary" />
          </div>
        ) : null}

        <div className="max-h-[65vh] overflow-auto">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
              <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 font-medium">ID</th>
                <th className="px-4 py-3 font-medium">Class</th>
                <th className="px-4 py-3 font-medium">Gender</th>
                <th className="px-4 py-3 font-medium">Guardian</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-border transition-colors hover:bg-muted/40"
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border">
                        {row.photo_url ? (
                          <Image
                            src={row.photo_url}
                            alt=""
                            fill
                            sizes="36px"
                            className="object-cover"
                            unoptimized
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <UserRound className="h-4 w-4" aria-hidden />
                          </span>
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{row.full_name}</p>
                        {row.date_of_birth ? (
                          <p className="text-xs text-muted-foreground">DOB {row.date_of_birth}</p>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs">
                    {row.student_id}
                  </td>
                  <td className="px-4 py-2.5">
                    {row.class_name ?? <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-4 py-2.5">{row.gender === "F" ? "Female" : "Male"}</td>
                  <td className="px-4 py-2.5">
                    <p className="truncate">{row.guardian_name ?? "—"}</p>
                    {row.guardian_phone ? (
                      <p className="text-xs text-muted-foreground">{row.guardian_phone}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge className={STATUS_BADGE[row.status].className} variant="secondary">
                      {STATUS_BADGE[row.status].label}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Actions for ${row.full_name}`}
                        >
                          <MoreHorizontal className="h-4 w-4" aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        {canEdit ? (
                          <StudentDialog
                            classes={classes}
                            student={row}
                            trigger={
                              <DropdownMenuItem onSelect={(event) => event.preventDefault()}>
                                <Pencil className="h-4 w-4" aria-hidden /> Edit details
                              </DropdownMenuItem>
                            }
                          />
                        ) : null}
                        <DropdownMenuItem asChild>
                          <Link href={`/report-cards?student=${row.id}`}>
                            <FileText className="h-4 w-4" aria-hidden /> Report card
                          </Link>
                        </DropdownMenuItem>
                        {canDelete ? (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onSelect={() => setToDelete(row)}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden /> Delete student
                            </DropdownMenuItem>
                          </>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <UserRound className="h-7 w-7" aria-hidden />
            </span>
            <div>
              <p className="font-medium">No students yet</p>
              <p className="text-sm text-muted-foreground">
                Add them one by one, or import your class list from Excel in one go.
              </p>
            </div>
            {canEdit ? (
              <div className="flex flex-wrap justify-center gap-2">
                <ImportStudentsDialog />
                <StudentDialog classes={classes} />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Pagination */}
      {rows.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-muted-foreground">
            Showing {(page - 1) * 25 + 1}–{Math.min(page * 25, total)} of {total} students
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setParam("page", String(page - 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden /> Previous
            </Button>
            <span className="text-muted-foreground">
              Page {page} of {pageCount}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pageCount}
              onClick={() => setParam("page", String(page + 1))}
            >
              Next <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}

      <AlertDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => (open ? null : setToDelete(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the student, their scores and report cards for every assessment. This
              cannot be undone — withdraw the student instead if they simply left the school.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              Delete student
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
