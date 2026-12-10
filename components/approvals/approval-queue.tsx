"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MessageSquareWarning,
  Send,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { STATUS_BADGE } from "@/components/results/sheet-approval";
import { approveSheet, returnSheet, submitSheet } from "@/lib/computation/approval-actions";
import type { ApprovalRow } from "@/lib/data/sheets";

export function ApprovalQueue({ rows }: { rows: ApprovalRow[] }) {
  const [pending, startTransition] = useTransition();
  const [returning, setReturning] = useState<ApprovalRow | null>(null);
  const [comment, setComment] = useState("");
  const router = useRouter();

  function run(action: () => Promise<{ error: string | null; message?: string }>, done?: () => void) {
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Done.");
      done?.();
      router.refresh();
    });
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ClipboardCheck className="h-7 w-7" aria-hidden />
        </span>
        <div>
          <p className="font-medium">No score sheets yet</p>
          <p className="text-sm text-muted-foreground">
            Sheets appear here as soon as teachers start entering marks for an assessment.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/results">Go to score entry</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="max-h-[65vh] overflow-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="sticky top-0 z-10 bg-muted/95 text-left text-xs uppercase tracking-wide text-muted-foreground backdrop-blur">
              <tr>
                <th className="px-4 py-3 font-medium">Sheet</th>
                <th className="px-4 py-3 font-medium">Assessment</th>
                <th className="px-4 py-3 font-medium">Marks entered</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const badge = STATUS_BADGE[row.status];
                const complete = row.students > 0 && row.entered >= row.students;
                return (
                  <tr key={row.id} className="border-t border-border align-top hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <p className="font-medium">
                        {row.className} · {row.subjectName}
                      </p>
                      {row.status === "RETURNED" && row.returnComment ? (
                        <p className="mt-1 max-w-sm text-xs text-warning">
                          <MessageSquareWarning className="mr-1 inline h-3 w-3" aria-hidden />
                          {row.returnComment}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p>{row.assessmentName}</p>
                      {row.deadline ? (
                        <p className="text-xs text-muted-foreground">
                          due {new Date(row.deadline).toLocaleDateString("en-GB")}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <span className={complete ? "text-foreground" : "text-warning"}>
                        {row.entered}/{row.students}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {row.status === "SUBMITTED" ? (
                          <>
                            <Button
                              size="sm"
                              disabled={pending}
                              onClick={() => run(() => approveSheet(row.id))}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={pending}
                              onClick={() => {
                                setReturning(row);
                                setComment("");
                              }}
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden /> Return
                            </Button>
                          </>
                        ) : row.status === "DRAFT" || row.status === "RETURNED" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={pending}
                            onClick={() =>
                              run(() =>
                                submitSheet({
                                  assessmentId: row.assessmentId,
                                  classId: row.classId,
                                  subjectId: row.subjectId,
                                }),
                              )
                            }
                          >
                            <Send className="h-3.5 w-3.5" aria-hidden /> Submit
                          </Button>
                        ) : null}
                        <Button asChild size="sm" variant="ghost">
                          <Link
                            href={`/results?class=${row.classId}&assessment=${row.assessmentId}&subject=${row.subjectId}`}
                          >
                            Open <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                          </Link>
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={Boolean(returning)} onOpenChange={(open) => (open ? null : setReturning(null))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Return {returning?.className} · {returning?.subjectName}
            </DialogTitle>
            <DialogDescription>Explain what needs correcting before it can be approved.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="queue-return-comment">Note to the teacher</Label>
            <Textarea
              id="queue-return-comment"
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Marks for 3 students look incomplete — please check and resubmit."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReturning(null)} disabled={pending}>
              Cancel
            </Button>
            <Button
              disabled={pending || comment.trim().length < 5}
              onClick={() =>
                returning &&
                run(() => returnSheet(returning.id, comment), () => setReturning(null))
              }
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              Return sheet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
