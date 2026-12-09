"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { updateSchoolProfile, type SchoolProfileState } from "@/app/(dashboard)/settings/actions";
import type { School } from "@/lib/supabase/database.types";

const initialState: SchoolProfileState = { error: null, success: false };

export function SchoolProfileForm({ school, canEdit }: { school: School; canEdit: boolean }) {
  const [state, formAction, pending] = useActionState(updateSchoolProfile, initialState);

  useEffect(() => {
    if (state.success) toast.success("School profile saved.");
  }, [state]);

  if (!canEdit) {
    return (
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        {(
          [
            ["School name", school.name],
            ["Motto", school.motto ?? "—"],
            ["Address", school.address ?? "—"],
            ["Phone", school.phone ?? "—"],
            ["Email", school.email ?? "—"],
            ["Region", school.region ?? "—"],
            ["District", school.district ?? "—"],
            ["Head teacher", school.head_teacher_name ?? "—"],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="name">School name *</Label>
          <Input id="name" name="name" defaultValue={school.name} required maxLength={160} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="motto">Motto</Label>
          <Textarea
            id="motto"
            name="motto"
            defaultValue={school.motto ?? ""}
            rows={2}
            maxLength={240}
            placeholder="e.g. Education for Discipline"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="region">Region</Label>
          <Input id="region" name="region" defaultValue={school.region ?? ""} maxLength={80} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="district">District / Municipal</Label>
          <Input
            id="district"
            name="district"
            defaultValue={school.district ?? ""}
            maxLength={80}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="address">Address</Label>
          <Textarea
            id="address"
            name="address"
            defaultValue={school.address ?? ""}
            rows={2}
            maxLength={300}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" defaultValue={school.phone ?? ""} maxLength={40} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={school.email ?? ""}
            maxLength={200}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="head_teacher_name">Head teacher name</Label>
          <Input
            id="head_teacher_name"
            name="head_teacher_name"
            defaultValue={school.head_teacher_name ?? ""}
            maxLength={160}
          />
        </div>
      </div>

      {state.error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
