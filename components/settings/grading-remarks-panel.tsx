"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquareQuote, Plus, Save, Scale, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  deleteRemarkTemplate,
  saveGradingScale,
  saveRemarkTemplate,
  type ManageState,
} from "@/app/(dashboard)/settings/manage-actions";

const initialState: ManageState = { error: null };

export interface GradeBand {
  id: string;
  min_score: number;
  max_score: number;
  grade: number;
  remark: string;
  is_pass: boolean;
}

export function GradingPanel({ bands, canEdit }: { bands: GradeBand[]; canEdit: boolean }) {
  const [rows, setRows] = useState(bands);
  const [state, formAction, pending] = useActionState(saveGradingScale, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.message) {
      toast.success(state.message);
      router.refresh();
    }
  }, [state, router]);

  function update(id: string, patch: Partial<GradeBand>) {
    setRows((current) => current.map((band) => (band.id === id ? { ...band, ...patch } : band)));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Scale className="h-4 w-4 text-primary" aria-hidden /> Grading scale
        </CardTitle>
        <CardDescription>
          BECE-style bands used to turn totals into grades, remarks and aggregates. Edits apply to
          every analysis and report card on the next calculation.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="bands" value={JSON.stringify(rows)} />
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Grade</th>
                  <th className="px-3 py-2 font-medium">From</th>
                  <th className="px-3 py-2 font-medium">To</th>
                  <th className="px-3 py-2 font-medium">Remark</th>
                  <th className="px-3 py-2 font-medium">Pass</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((band) => (
                  <tr key={band.id} className="border-t border-border">
                    <td className="px-3 py-2 font-semibold">{band.grade}</td>
                    <td className="px-3 py-2">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={band.min_score}
                        disabled={!canEdit}
                        onChange={(event) =>
                          update(band.id, { min_score: Number(event.target.value) })
                        }
                        className="h-8 w-20"
                        aria-label={`Grade ${band.grade} minimum score`}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={band.max_score}
                        disabled={!canEdit}
                        onChange={(event) =>
                          update(band.id, { max_score: Number(event.target.value) })
                        }
                        className="h-8 w-20"
                        aria-label={`Grade ${band.grade} maximum score`}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={band.remark}
                        disabled={!canEdit}
                        maxLength={40}
                        onChange={(event) => update(band.id, { remark: event.target.value })}
                        className="h-8"
                        aria-label={`Grade ${band.grade} remark`}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Switch
                        checked={band.is_pass}
                        disabled={!canEdit}
                        onCheckedChange={(checked) => update(band.id, { is_pass: checked })}
                        aria-label={`Grade ${band.grade} counts as a pass`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {state.error ? (
            <Alert variant="destructive" className="py-2">
              <AlertDescription className="text-xs">{state.error}</AlertDescription>
            </Alert>
          ) : null}

          {canEdit ? (
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Save className="h-3.5 w-3.5" aria-hidden />
              )}
              Save grading scale
            </Button>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

export interface RemarkRow {
  id: string;
  scope: "CLASS_TEACHER" | "HEAD_TEACHER";
  min_aggregate: number | null;
  max_aggregate: number | null;
  remark: string;
}

export function RemarksPanel({ templates, canEdit }: { templates: RemarkRow[]; canEdit: boolean }) {
  const [state, formAction, pending] = useActionState(saveRemarkTemplate, initialState);
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (state.message) {
      toast.success(state.message);
      router.refresh();
    }
  }, [state, router]);

  async function remove(id: string) {
    setDeletingId(id);
    const result = await deleteRemarkTemplate(id);
    setDeletingId(null);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message ?? "Remark deleted.");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquareQuote className="h-4 w-4 text-primary" aria-hidden /> Remark bank
        </CardTitle>
        <CardDescription>
          Remarks are picked automatically from these rules using the student&apos;s aggregate — one
          bank for the class teacher, one for the head teacher. Report cards fall back to the
          nearest match.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          {(["CLASS_TEACHER", "HEAD_TEACHER"] as const).map((scope) => (
            <div key={scope} className="space-y-2">
              <p className="text-sm font-semibold">
                {scope === "CLASS_TEACHER" ? "Class teacher remarks" : "Head teacher remarks"}
              </p>
              <ul className="space-y-2">
                {templates
                  .filter((template) => template.scope === scope)
                  .map((template) => (
                    <li
                      key={template.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-border p-3"
                    >
                      <div className="min-w-0">
                        <Badge variant="secondary" className="mb-1 text-[10px]">
                          Aggregate {template.min_aggregate ?? 0}–{template.max_aggregate ?? "∞"}
                        </Badge>
                        <p className="text-sm">{template.remark}</p>
                      </div>
                      {canEdit ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Delete remark"
                          className="text-destructive hover:text-destructive"
                          disabled={deletingId === template.id}
                          onClick={() => remove(template.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      ) : null}
                    </li>
                  ))}
                {templates.filter((template) => template.scope === scope).length === 0 ? (
                  <li className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">
                    No remarks for this scope yet.
                  </li>
                ) : null}
              </ul>
            </div>
          ))}
        </div>

        {canEdit ? (
          <form
            action={formAction}
            className="space-y-3 rounded-xl border border-dashed border-border p-3"
          >
            <p className="text-sm font-medium">Add a remark rule</p>
            <div className="grid gap-2 sm:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="remark-scope" className="text-xs">
                  Scope
                </Label>
                <Select name="scope" defaultValue="CLASS_TEACHER">
                  <SelectTrigger id="remark-scope">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CLASS_TEACHER">Class teacher</SelectItem>
                    <SelectItem value="HEAD_TEACHER">Head teacher</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="remark-min" className="text-xs">
                  Min aggregate
                </Label>
                <Input
                  id="remark-min"
                  name="min_aggregate"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={6}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="remark-max" className="text-xs">
                  Max aggregate
                </Label>
                <Input
                  id="remark-max"
                  name="max_aggregate"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={12}
                  required
                />
              </div>
              <div className="space-y-1 sm:col-span-4">
                <Label htmlFor="remark-text" className="text-xs">
                  Remark
                </Label>
                <Textarea
                  id="remark-text"
                  name="remark"
                  rows={2}
                  maxLength={400}
                  required
                  placeholder="Excellent performance — keep it up!"
                />
              </div>
            </div>
            {state.error ? (
              <Alert variant="destructive" className="py-2">
                <AlertDescription className="text-xs">{state.error}</AlertDescription>
              </Alert>
            ) : null}
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Plus className="h-3.5 w-3.5" aria-hidden />
              )}
              Add remark
            </Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}
