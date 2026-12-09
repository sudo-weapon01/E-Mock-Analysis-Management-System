"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Camera, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  createStudent,
  updateStudent,
  type StudentActionState,
} from "@/app/(dashboard)/students/actions";
import type { ClassOption, StudentTableRow } from "@/lib/data/students";

const initialState: StudentActionState = { error: null, success: false };

export interface StudentDialogProps {
  classes: ClassOption[];
  student?: StudentTableRow;
  trigger?: React.ReactNode;
  defaultClassId?: string;
}

export function StudentDialog({ classes, student, trigger, defaultClassId }: StudentDialogProps) {
  const [open, setOpen] = useState(false);
  const [gender, setGender] = useState(student?.gender ?? "M");
  const [status, setStatus] = useState(student?.status ?? "ACTIVE");
  const [preview, setPreview] = useState<string | null>(student?.photo_url ?? null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const formId = useId();

  const action = student ? updateStudent : createStudent;
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.success) {
      toast.success(student ? "Student updated." : "Student added.", {
        description: student ? undefined : "You can now attach scores and a report card.",
      });
      setOpen(false);
      router.refresh();
    }
  }, [state, router, student]);

  function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <UserPlus className="h-4 w-4" aria-hidden />
            Add student
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{student ? "Edit student" : "Add a student"}</DialogTitle>
          <DialogDescription>
            {student
              ? "Update the record — changes appear on report cards and rankings immediately."
              : "Passport photos are optional but make report cards look complete."}
          </DialogDescription>
        </DialogHeader>

        <form id={formId} action={formAction} className="space-y-4">
          {student ? <input type="hidden" name="id" value={student.id} /> : null}

          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-muted/40 p-4">
            <div className="relative h-20 w-20 overflow-hidden rounded-xl bg-background ring-1 ring-border">
              {preview ? (
                <Image
                  src={preview}
                  alt=""
                  fill
                  sizes="80px"
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <Camera className="h-6 w-6" aria-hidden />
                </span>
              )}
            </div>
            <div className="min-w-0">
              <Label htmlFor={`${formId}-photo`}>Passport photo</Label>
              <p className="mb-2 text-xs text-muted-foreground">PNG, JPG or WebP · max 5 MB</p>
              <Input
                id={`${formId}-photo`}
                ref={fileRef}
                name="photo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={onFileChange}
                className="h-9 cursor-pointer text-xs file:mr-2 file:h-7 file:rounded-md file:border-0 file:bg-primary/10 file:px-2 file:text-xs file:font-medium file:text-primary"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`${formId}-first`}>First name *</Label>
              <Input
                id={`${formId}-first`}
                name="first_name"
                required
                maxLength={80}
                defaultValue={student?.first_name}
                placeholder="Kwame"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${formId}-last`}>Last name *</Label>
              <Input
                id={`${formId}-last`}
                name="last_name"
                required
                maxLength={80}
                defaultValue={student?.last_name}
                placeholder="Mensah"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${formId}-middle`}>Middle name</Label>
              <Input
                id={`${formId}-middle`}
                name="middle_name"
                maxLength={80}
                defaultValue={student?.middle_name ?? ""}
                placeholder="Optional"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${formId}-sid`}>Student ID</Label>
              <Input
                id={`${formId}-sid`}
                name="student_id"
                maxLength={40}
                defaultValue={student?.student_id ?? ""}
                placeholder="Auto-generated when left blank"
              />
            </div>

            <div className="space-y-2">
              <Label>Gender *</Label>
              <Select value={gender} onValueChange={(value) => setGender(value as "M" | "F")}>
                <SelectTrigger aria-label="Gender">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="M">Male</SelectItem>
                  <SelectItem value="F">Female</SelectItem>
                </SelectContent>
              </Select>
              <input type="hidden" name="gender" value={gender} />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${formId}-dob`}>Date of birth</Label>
              <Input
                id={`${formId}-dob`}
                name="date_of_birth"
                type="date"
                defaultValue={student?.date_of_birth ?? ""}
              />
            </div>

            <div className="space-y-2">
              <Label>Class</Label>
              <Select name="class_id" defaultValue={student?.class_id ?? defaultClassId ?? ""}>
                <SelectTrigger aria-label="Class">
                  <SelectValue placeholder="Not assigned" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name} · {cls.studentCount} students
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as StudentTableRow["status"])}
              >
                <SelectTrigger aria-label="Status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="WITHDRAWN">Withdrawn</SelectItem>
                  <SelectItem value="GRADUATED">Graduated</SelectItem>
                </SelectContent>
              </Select>
              <input type="hidden" name="status" value={status} />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${formId}-guardian`}>Guardian name</Label>
              <Input
                id={`${formId}-guardian`}
                name="guardian_name"
                maxLength={120}
                defaultValue={student?.guardian_name ?? ""}
                placeholder="Mr Mensah"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${formId}-phone`}>Guardian phone</Label>
              <Input
                id={`${formId}-phone`}
                name="guardian_phone"
                maxLength={40}
                defaultValue={student?.guardian_phone ?? ""}
                placeholder="024 000 0000"
              />
            </div>
          </div>

          {state.error ? (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} type="button">
            Cancel
          </Button>
          <Button form={formId} type="submit" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            {student ? "Save changes" : "Add student"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
