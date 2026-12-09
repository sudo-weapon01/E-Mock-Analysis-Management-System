"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, LayoutGrid, Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  deleteClass,
  deleteSubject,
  saveClass,
  saveSubject,
  type ManageState,
} from "@/app/(dashboard)/settings/manage-actions";

const initialState: ManageState = { error: null };

export interface ManagedClass {
  id: string;
  name: string;
  level: number;
  class_teacher_id: string | null;
  teacher_name: string | null;
  student_count: number;
}

export interface ManagedSubject {
  id: string;
  name: string;
  code: string | null;
  type: "CORE" | "ELECTIVE";
  teacher_name: string | null;
}

export interface StaffOption {
  id: string;
  full_name: string;
  role: string;
}

function ClassForm({
  teachers,
  cls,
  onDone,
}: {
  teachers: StaffOption[];
  cls?: ManagedClass;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(saveClass, initialState);

  useEffect(() => {
    if (state.message) {
      toast.success(state.message);
      onDone();
    }
  }, [state, onDone]);

  return (
    <form action={formAction} className="space-y-3">
      {cls ? <input type="hidden" name="id" value={cls.id} /> : null}
      <div className="space-y-1">
        <Label htmlFor="class-name" className="text-xs">
          Class name
        </Label>
        <Input id="class-name" name="name" defaultValue={cls?.name} placeholder="JHS 1A" required />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="class-level" className="text-xs">
            Level
          </Label>
          <Select name="level" defaultValue={String(cls?.level ?? 1)}>
            <SelectTrigger id="class-level">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">JHS 1</SelectItem>
              <SelectItem value="2">JHS 2</SelectItem>
              <SelectItem value="3">JHS 3</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="class-teacher" className="text-xs">
            Class teacher
          </Label>
          <Select name="class_teacher_id" defaultValue={cls?.class_teacher_id ?? "none"}>
            <SelectTrigger id="class-teacher">
              <SelectValue placeholder="Unassigned" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Unassigned</SelectItem>
              {teachers.map((teacher) => (
                <SelectItem key={teacher.id} value={teacher.id}>
                  {teacher.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {state.error ? (
        <Alert variant="destructive" className="py-2">
          <AlertDescription className="text-xs">{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {cls ? "Save class" : "Add class"}
      </Button>
    </form>
  );
}

export function ClassesPanel({
  classes,
  teachers,
  canEdit,
}: {
  classes: ManagedClass[];
  teachers: StaffOption[];
  canEdit: boolean;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedClass | null>(null);
  const [deleting, setDeleting] = useState<ManagedClass | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    const result = await deleteClass(deleting.id);
    setBusy(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message ?? "Class deleted.");
    setDeleting(null);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <LayoutGrid className="h-4 w-4 text-primary" aria-hidden /> Classes
          </CardTitle>
          <CardDescription>
            Streams such as JHS 1A. Students are grouped by class and each class has one class
            teacher.
          </CardDescription>
        </div>
        {canEdit ? (
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" aria-hidden /> Add class
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add a class</DialogTitle>
              </DialogHeader>
              <ClassForm teachers={teachers} onDone={() => setAddOpen(false)} />
            </DialogContent>
          </Dialog>
        ) : null}
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Class</th>
                <th className="px-3 py-2 font-medium">Level</th>
                <th className="px-3 py-2 font-medium">Class teacher</th>
                <th className="px-3 py-2 font-medium">Students</th>
                {canEdit ? <th className="px-3 py-2 text-right font-medium">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {classes.map((cls) => (
                <tr key={cls.id} className="border-t border-border">
                  <td className="px-3 py-2 font-medium">{cls.name}</td>
                  <td className="px-3 py-2">JHS {cls.level}</td>
                  <td className="px-3 py-2">
                    {cls.teacher_name ?? <span className="text-muted-foreground">Unassigned</span>}
                  </td>
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Users className="h-3.5 w-3.5" aria-hidden /> {cls.student_count}
                    </span>
                  </td>
                  {canEdit ? (
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${cls.name}`}
                          onClick={() => setEditing(cls)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${cls.name}`}
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleting(cls)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
              {classes.length === 0 ? (
                <tr>
                  <td
                    colSpan={canEdit ? 5 : 4}
                    className="px-3 py-8 text-center text-sm text-muted-foreground"
                  >
                    No classes yet. Add JHS 1A, JHS 2A and JHS 3A to get started.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => (open ? null : setEditing(null))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit {editing?.name}</DialogTitle>
          </DialogHeader>
          {editing ? (
            <ClassForm teachers={teachers} cls={editing} onDone={() => setEditing(null)} />
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (open ? null : setDeleting(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This only works when the class has no students. Score sheets for the class are removed
              with it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={busy}
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
            >
              Delete class
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function SubjectForm({ subject, onDone }: { subject?: ManagedSubject; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(saveSubject, initialState);

  useEffect(() => {
    if (state.message) {
      toast.success(state.message);
      onDone();
    }
  }, [state, onDone]);

  return (
    <form action={formAction} className="space-y-3">
      {subject ? <input type="hidden" name="id" value={subject.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="subject-name" className="text-xs">
            Subject name
          </Label>
          <Input
            id="subject-name"
            name="name"
            defaultValue={subject?.name}
            placeholder="Mathematics"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="subject-code" className="text-xs">
            Code
          </Label>
          <Input
            id="subject-code"
            name="code"
            defaultValue={subject?.code ?? ""}
            placeholder="MTH"
            maxLength={12}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="subject-type" className="text-xs">
            Type
          </Label>
          <Select name="type" defaultValue={subject?.type ?? "CORE"}>
            <SelectTrigger id="subject-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CORE">Core</SelectItem>
              <SelectItem value="ELECTIVE">Elective</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {state.error ? (
        <Alert variant="destructive" className="py-2">
          <AlertDescription className="text-xs">{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {subject ? "Save subject" : "Add subject"}
      </Button>
    </form>
  );
}

export function SubjectsPanel({
  subjects,
  canEdit,
}: {
  subjects: ManagedSubject[];
  canEdit: boolean;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedSubject | null>(null);
  const [deleting, setDeleting] = useState<ManagedSubject | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    const result = await deleteSubject(deleting.id);
    setBusy(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message ?? "Subject deleted.");
    setDeleting(null);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-primary" aria-hidden /> Subjects
          </CardTitle>
          <CardDescription>
            Core subjects count towards the aggregate; electives are ranked separately. Grades
            follow the school grading scale.
          </CardDescription>
        </div>
        {canEdit ? (
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" aria-hidden /> Add subject
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add a subject</DialogTitle>
              </DialogHeader>
              <SubjectForm onDone={() => setAddOpen(false)} />
            </DialogContent>
          </Dialog>
        ) : null}
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Subject</th>
                <th className="px-3 py-2 font-medium">Code</th>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">Teacher</th>
                {canEdit ? <th className="px-3 py-2 text-right font-medium">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {subjects.map((subject) => (
                <tr key={subject.id} className="border-t border-border">
                  <td className="px-3 py-2 font-medium">{subject.name}</td>
                  <td className="px-3 py-2 font-mono text-xs">{subject.code ?? "—"}</td>
                  <td className="px-3 py-2">
                    <Badge variant={subject.type === "CORE" ? "default" : "secondary"}>
                      {subject.type === "CORE" ? "Core" : "Elective"}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    {subject.teacher_name ?? <span className="text-muted-foreground">—</span>}
                  </td>
                  {canEdit ? (
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${subject.name}`}
                          onClick={() => setEditing(subject)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${subject.name}`}
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleting(subject)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
              {subjects.length === 0 ? (
                <tr>
                  <td
                    colSpan={canEdit ? 5 : 4}
                    className="px-3 py-8 text-center text-sm text-muted-foreground"
                  >
                    No subjects yet — add the nine JHS subjects to begin.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => (open ? null : setEditing(null))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit {editing?.name}</DialogTitle>
          </DialogHeader>
          {editing ? <SubjectForm subject={editing} onDone={() => setEditing(null)} /> : null}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (open ? null : setDeleting(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Subjects with recorded scores cannot be deleted — withdraw them instead by leaving the
              scores in place.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={busy}
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
            >
              Delete subject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
