"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Plus, ShieldCheck, UserMinus, UserPlus } from "lucide-react";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  createTeacherAccount,
  setTeacherActive,
  setTeacherRole,
  type ManageState,
} from "@/app/(dashboard)/settings/manage-actions";

const initialState: ManageState = { error: null };

export interface StaffRow {
  id: string;
  full_name: string;
  role: "SUPER_ADMIN" | "ADMIN" | "CLASS_TEACHER" | "SUBJECT_TEACHER";
  is_active: boolean;
  must_change_password: boolean;
  email: string | null;
}

const ROLE_OPTIONS = [
  { value: "ADMIN", label: "Administrator" },
  { value: "CLASS_TEACHER", label: "Class teacher" },
  { value: "SUBJECT_TEACHER", label: "Subject teacher" },
] as const;

function AddTeacherDialog({ canEdit }: { canEdit: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(createTeacherAccount, initialState);

  useEffect(() => {
    if (state.message) {
      toast.success(state.message);
      setOpen(false);
    }
  }, [state]);

  if (!canEdit) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="h-3.5 w-3.5" aria-hidden /> Add teacher
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create a teacher account</DialogTitle>
          <DialogDescription>
            The teacher signs in with this email and the temporary password, then must choose a new
            password before reaching the dashboard.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="teacher-name" className="text-xs">
              Full name
            </Label>
            <Input
              id="teacher-name"
              name="full_name"
              placeholder="Yaw Mensah"
              required
              maxLength={120}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="teacher-email" className="text-xs">
              Email address
            </Label>
            <Input
              id="teacher-email"
              name="email"
              type="email"
              placeholder="yaw.mensah@school.edu.gh"
              required
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="teacher-role" className="text-xs">
              Role
            </Label>
            <Select name="role" defaultValue="CLASS_TEACHER">
              <SelectTrigger id="teacher-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="teacher-password" className="text-xs">
              Temporary password
            </Label>
            <Input
              id="teacher-password"
              name="password"
              type="text"
              placeholder="At least 8 characters with a number"
              required
              minLength={8}
              autoComplete="new-password"
            />
            <p className="text-xs text-muted-foreground">
              Share it privately — the teacher is forced to change it on first sign-in.
            </p>
          </div>

          {state.error ? (
            <Alert variant="destructive" className="py-2">
              <AlertDescription className="text-xs">{state.error}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <KeyRound className="h-4 w-4" aria-hidden />
            )}
            {pending ? "Creating…" : "Create account"}
          </Button>
        </form>

        <DialogFooter className="sm:justify-start">
          <p className="text-xs text-muted-foreground">
            Accounts are created with the service role on the server — never from the browser.
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TeachersPanel({
  staff,
  currentUserId,
  canEdit,
}: {
  staff: StaffRow[];
  currentUserId: string;
  canEdit: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function changeRole(id: string, role: string) {
    startTransition(async () => {
      const result = await setTeacherRole(id, role);
      if (result.error) toast.error(result.error);
      else {
        toast.success(result.message ?? "Role updated.");
        router.refresh();
      }
    });
  }

  function toggleActive(id: string, isActive: boolean) {
    startTransition(async () => {
      const result = await setTeacherActive(id, isActive);
      if (result.error) toast.error(result.error);
      else {
        toast.success(result.message ?? "Updated.");
        router.refresh();
      }
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden /> Teachers &amp; accounts
          </CardTitle>
          <CardDescription>
            Roles decide what each person can do: administrators manage the school, class teachers
            own a class, subject teachers enter scores for their subjects.
          </CardDescription>
        </div>
        <AddTeacherDialog canEdit={canEdit} />
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Status</th>
                {canEdit ? <th className="px-3 py-2 text-right font-medium">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {staff.map((member) => (
                <tr key={member.id} className="border-t border-border">
                  <td className="px-3 py-2">
                    <p className="font-medium">{member.full_name || "—"}</p>
                    {member.email ? (
                      <p className="text-xs text-muted-foreground">{member.email}</p>
                    ) : null}
                    {member.id === currentUserId ? (
                      <span className="text-xs text-primary">That&apos;s you</span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    {canEdit && member.id !== currentUserId && member.role !== "SUPER_ADMIN" ? (
                      <Select
                        value={member.role}
                        onValueChange={(value) => changeRole(member.id, value)}
                        disabled={pending}
                      >
                        <SelectTrigger
                          className="h-8 w-[170px]"
                          aria-label={`Role for ${member.full_name}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-sm">
                        {ROLE_OPTIONS.find((r) => r.value === member.role)?.label ?? "Super Admin"}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={member.is_active ? "success" : "destructive"}>
                      {member.is_active ? "Active" : "Suspended"}
                    </Badge>
                    {member.must_change_password ? (
                      <Badge variant="warning" className="ml-1">
                        First login
                      </Badge>
                    ) : null}
                  </td>
                  {canEdit ? (
                    <td className="px-3 py-2 text-right">
                      {member.id !== currentUserId ? (
                        <Button
                          size="sm"
                          variant={member.is_active ? "ghost" : "outline"}
                          disabled={pending}
                          onClick={() => toggleActive(member.id, !member.is_active)}
                        >
                          {member.is_active ? (
                            <>
                              <UserMinus className="h-3.5 w-3.5" aria-hidden /> Suspend
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" aria-hidden /> Reactivate
                            </>
                          )}
                        </Button>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              ))}
              {staff.length === 0 ? (
                <tr>
                  <td
                    colSpan={canEdit ? 4 : 3}
                    className="px-3 py-8 text-center text-sm text-muted-foreground"
                  >
                    No teacher accounts yet — add the first one.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
