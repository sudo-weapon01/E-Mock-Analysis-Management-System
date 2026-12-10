"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Loader2, Megaphone, Plus, Trash2, Wrench, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { deleteAnnouncement, saveAnnouncement } from "@/lib/super-admin/actions";

export interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  type: "INFO" | "MAINTENANCE" | "NEW_FEATURE";
  startsAt: string;
  endsAt: string | null;
  targetCount: number;
  createdByName: string | null;
}

const TYPE_META = {
  INFO: { label: "Info", icon: Megaphone, badge: "default" as const },
  MAINTENANCE: { label: "Maintenance", icon: Wrench, badge: "warning" as const },
  NEW_FEATURE: { label: "New feature", icon: Sparkles, badge: "success" as const },
};

function ComposeDialog({ schoolOptions }: { schoolOptions: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<"INFO" | "MAINTENANCE" | "NEW_FEATURE">("INFO");
  const [targets, setTargets] = useState<string[]>([]);
  const router = useRouter();

  function toggleTarget(id: string) {
    setTargets((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );
  }

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await saveAnnouncement({
        title: String(formData.get("title") ?? ""),
        body: String(formData.get("body") ?? ""),
        type,
        targetSchoolIds: targets,
        endsAt: String(formData.get("endsAt") ?? ""),
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      toast.success(result.message ?? "Announcement published.");
      setOpen(false);
      setTargets([]);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" aria-hidden /> New announcement
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Publish an announcement</DialogTitle>
          <DialogDescription>
            Shows as a dismissible banner on school dashboards. Leave every school unselected to broadcast
            to the whole platform.
          </DialogDescription>
        </DialogHeader>

        <form id="announcement-form" action={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="announcement-title">Title *</Label>
            <Input
              id="announcement-title"
              name="title"
              required
              maxLength={140}
              placeholder="Mock 2 scores lock on Friday"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="announcement-body">Message *</Label>
            <Textarea
              id="announcement-body"
              name="body"
              required
              maxLength={2000}
              rows={4}
              placeholder="Approved sheets become read-only. Submit yours before 4pm on Friday."
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(value) => setType(value as typeof type)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INFO">Info</SelectItem>
                  <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                  <SelectItem value="NEW_FEATURE">New feature</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="announcement-ends">Ends on (optional)</Label>
              <Input id="announcement-ends" name="endsAt" type="date" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Audience</Label>
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-border p-2">
              <label className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                <input
                  type="checkbox"
                  checked={targets.length === 0}
                  onChange={() => setTargets([])}
                  className="h-4 w-4 accent-primary"
                />
                All schools
              </label>
              {schoolOptions.map((school) => (
                <label
                  key={school.id}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={targets.includes(school.id)}
                    onChange={() => toggleTarget(school.id)}
                    className="h-4 w-4 accent-primary"
                  />
                  {school.name}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {targets.length === 0
                ? "Broadcasting to every school."
                : `Only ${targets.length} selected school${targets.length === 1 ? "" : "s"} will see it.`}
            </p>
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
          <Button type="submit" form="announcement-form" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            Publish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AnnouncementsManager({
  rows,
  schoolOptions,
}: {
  rows: AnnouncementRow[];
  schoolOptions: { id: string; name: string }[];
}) {
  const [pending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);
  const router = useRouter();

  function remove(id: string) {
    setDeleting(id);
    startTransition(async () => {
      const result = await deleteAnnouncement(id);
      setDeleting(null);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Announcement deleted.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <ComposeDialog schoolOptions={schoolOptions} />
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <Megaphone className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 font-medium">No announcements yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Publish exam-timetable changes, maintenance windows or new features so every school hears it
            from you first.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {rows.map((row) => {
            const meta = TYPE_META[row.type];
            const Icon = meta.icon;
            const live =
              (!row.endsAt || new Date(row.endsAt) > new Date()) && new Date(row.startsAt) <= new Date();
            return (
              <article key={row.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start gap-2">
                  <span className="mt-0.5 rounded-lg bg-primary/10 p-1.5 text-primary">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{row.title}</h3>
                      <Badge variant={meta.badge}>{meta.label}</Badge>
                      <Badge variant={live ? "outline" : "secondary"}>
                        {live ? "Live" : "Expired"}
                      </Badge>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{row.body}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3 w-3" aria-hidden />
                        {new Date(row.startsAt).toLocaleDateString("en-GB")}
                        {row.endsAt
                          ? ` → ${new Date(row.endsAt).toLocaleDateString("en-GB")}`
                          : " → until removed"}
                      </span>
                      <span>
                        {row.targetCount === 0
                          ? "All schools"
                          : `${row.targetCount} school${row.targetCount === 1 ? "" : "s"}`}
                      </span>
                      {row.createdByName ? <span>by {row.createdByName}</span> : null}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${row.title}`}
                    disabled={pending && deleting === row.id}
                    onClick={() => remove(row.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    {pending && deleting === row.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <Trash2 className="h-4 w-4" aria-hidden />
                    )}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
