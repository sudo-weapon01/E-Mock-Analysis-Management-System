"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { createSchoolWithAdmin, setSchoolStatus } from "@/lib/super-admin/actions";

export interface SchoolRow {
  id: string;
  name: string;
  region: string | null;
  district: string | null;
  status: "ACTIVE" | "SUSPENDED";
  setupStep: number;
  joinedAt: string;
  students: number;
  staff: number;
  suspensionReason: string | null;
}

function CreateSchoolDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function submit(formData: FormData) {
    setError(null);
    const payload = {
      name: String(formData.get("name") ?? ""),
      motto: String(formData.get("motto") ?? ""),
      region: String(formData.get("region") ?? ""),
      district: String(formData.get("district") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      adminName: String(formData.get("adminName") ?? ""),
      adminEmail: String(formData.get("adminEmail") ?? ""),
      adminPassword: String(formData.get("adminPassword") ?? ""),
    };

    startTransition(async () => {
      const result = await createSchoolWithAdmin(payload);
      if (result.error) {
        setError(result.error);
        return;
      }
      toast.success(result.message ?? "School created.");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" aria-hidden /> New school
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a school</DialogTitle>
          <DialogDescription>
            Creates the school and its first administrator. They sign in with the temporary password and
            must change it, then finish the setup checklist.
          </DialogDescription>
        </DialogHeader>

        <form
          id="create-school-form"
          action={submit}
          className="space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="school-name">School name *</Label>
              <Input id="school-name" name="name" required maxLength={160} placeholder="Glory JHS" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="school-motto">Motto</Label>
              <Input id="school-motto" name="motto" maxLength={240} placeholder="Education for Discipline" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="school-phone">Phone</Label>
              <Input id="school-phone" name="phone" maxLength={40} placeholder="+233 20 000 0000" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="school-region">Region</Label>
              <Input id="school-region" name="region" maxLength={80} placeholder="Greater Accra" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="school-district">District</Label>
              <Input id="school-district" name="district" maxLength={80} placeholder="Accra Metro" />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-3">
            <p className="mb-2 text-sm font-medium">First administrator</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="admin-name">Full name *</Label>
                <Input id="admin-name" name="adminName" required maxLength={120} placeholder="Ama Boateng" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-email">Email *</Label>
                <Input
                  id="admin-email"
                  name="adminEmail"
                  type="email"
                  required
                  placeholder="admin@school.edu.gh"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-password">Temporary password *</Label>
                <Input
                  id="admin-password"
                  name="adminPassword"
                  type="text"
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                />
              </div>
            </div>
          </div>

          {error ? (
            <Alert variant="destructive" className="py-2">
              <AlertDescription className="text-xs">{error}</AlertDescription>
            </Alert>
          ) : null}
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form="create-school-form" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            Create school
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SchoolsManager({ rows }: { rows: SchoolRow[] }) {
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState<SchoolRow | null>(null);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(
      (row) =>
        row.name.toLowerCase().includes(term) ||
        (row.region ?? "").toLowerCase().includes(term) ||
        (row.district ?? "").toLowerCase().includes(term),
    );
  }, [rows, search]);

  function suspend() {
    if (!target) return;
    startTransition(async () => {
      const result = await setSchoolStatus({
        schoolId: target.id,
        status: "SUSPENDED",
        reason,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "School suspended.");
      setTarget(null);
      setReason("");
      router.refresh();
    });
  }

  function activate(school: SchoolRow) {
    startTransition(async () => {
      const result = await setSchoolStatus({ schoolId: school.id, status: "ACTIVE" });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "School reactivated.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search schools, region or district"
            aria-label="Search schools"
            className="pl-9"
          />
        </div>
        <div className="ml-auto">
          <CreateSchoolDialog />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="max-h-[65vh] overflow-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="sticky top-0 z-10 bg-muted/95 text-left text-xs uppercase tracking-wide text-muted-foreground backdrop-blur">
              <tr>
                <th className="px-4 py-3 font-medium">School</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Students</th>
                <th className="px-4 py-3 font-medium">Staff</th>
                <th className="px-4 py-3 font-medium">Setup</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((school) => (
                <tr key={school.id} className="border-t border-border align-top hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <p className="flex items-center gap-2 font-medium">
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                      {school.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      joined {new Date(school.joinedAt).toLocaleDateString("en-GB")}
                    </p>
                    {school.status === "SUSPENDED" && school.suspensionReason ? (
                      <p className="mt-1 max-w-xs text-xs text-destructive">{school.suspensionReason}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    {[school.region, school.district].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-3">{school.students}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                      {school.staff}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={school.setupStep >= 7 ? "success" : "secondary"}>
                      {school.setupStep >= 7 ? "Complete" : `${school.setupStep}/7`}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={school.status === "ACTIVE" ? "success" : "destructive"}>
                      {school.status === "ACTIVE" ? "Active" : "Suspended"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {school.status === "ACTIVE" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={pending}
                        onClick={() => {
                          setTarget(school);
                          setReason("");
                        }}
                      >
                        <PauseCircle className="h-3.5 w-3.5" aria-hidden /> Suspend
                      </Button>
                    ) : (
                      <Button size="sm" disabled={pending} onClick={() => activate(school)}>
                        <PlayCircle className="h-3.5 w-3.5" aria-hidden /> Activate
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    No schools match that search.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={Boolean(target)} onOpenChange={(open) => (open ? null : setTarget(null))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Suspend {target?.name}?</DialogTitle>
            <DialogDescription>
              Every user of this school is blocked at sign-in and sees your reason. Their data is kept and
              restored when you reactivate.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="suspend-reason">Reason shown to the school</Label>
            <Input
              id="suspend-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={300}
              placeholder="Outstanding subscription — contact the platform administrator."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={pending}>
              Cancel
            </Button>
            <Button
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={suspend}
              disabled={pending || reason.trim().length < 5}
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              Suspend school
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
