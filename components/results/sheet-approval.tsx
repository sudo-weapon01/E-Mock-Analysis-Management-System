"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock3,
  Loader2,
  RotateCcw,
  Send,
  Undo2,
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
import {
  approveSheet,
  reopenSheet,
  returnSheet,
  submitSheet,
} from "@/lib/computation/approval-actions";
import type { SheetStatus } from "@/lib/data/sheets";

export const STATUS_BADGE: Record<
  SheetStatus,
  { label: string; variant: "secondary" | "info" | "success" | "warning" | "destructive" }
> = {
  DRAFT: { label: "Draft", variant: "secondary" },
  SUBMITTED: { label: "Submitted", variant: "info" },
  APPROVED: { label: "Approved", variant: "success" },
  RETURNED: { label: "Returned", variant: "warning" },
};

/**
 * Approval controls for one score sheet: the teacher submits, the school
 * administrator approves, returns with a note, or reopens an approved sheet.
 */
export function SheetApproval({
  assessmentId,
  classId,
  subjectId,
  sheetId,
  status,
  returnComment,
  submittedAt,
  canReview,
  canSubmit,
}: {
  assessmentId: string;
  classId: string;
  subjectId: string;
  sheetId: string | null;
  status: SheetStatus;
  returnComment: string | null;
  submittedAt: string | null;
  canReview: boolean;
  canSubmit: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [returnOpen, setReturnOpen] = useState(false);
  const [comment, setComment] = useState("");
  const router = useRouter();

  const badge = STATUS_BADGE[status];

  function run(action: () => Promise<{ error: string | null; message?: string }>, close?: () => void) {
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Done.");
      close?.();
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Badge variant={badge.variant} className="gap-1">
          {status === "SUBMITTED" ? (
            <Clock3 className="h-3 w-3" aria-hidden />
          ) : status === "APPROVED" ? (
            <CheckCircle2 className="h-3 w-3" aria-hidden />
          ) : status === "RETURNED" ? (
            <Undo2 className="h-3 w-3" aria-hidden />
          ) : null}
          {badge.label}
        </Badge>

        {status === "APPROVED" ? (
          <Badge variant="secondary" className="gap-1">
            Locked for editing
          </Badge>
        ) : null}

        {(status === "DRAFT" || status === "RETURNED") && canSubmit ? (
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              run(() => submitSheet({ assessmentId, classId, subjectId }))
            }
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Send className="h-3.5 w-3.5" aria-hidden />}
            {status === "RETURNED" ? "Resubmit" : "Submit for approval"}
          </Button>
        ) : null}

        {status === "SUBMITTED" && canReview && sheetId ? (
          <>
            <Button
              size="sm"
              disabled={pending}
              onClick={() => run(() => approveSheet(sheetId))}
            >
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}
              Approve
            </Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => setReturnOpen(true)}>
              <XCircle className="h-3.5 w-3.5" aria-hidden /> Return
            </Button>
          </>
        ) : null}

        {status === "APPROVED" && canReview && sheetId ? (
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => run(() => reopenSheet(sheetId))}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reopen
          </Button>
        ) : null}
      </div>

      {submittedAt && status === "SUBMITTED" ? (
        <p className="text-xs text-muted-foreground">
          Submitted {new Date(submittedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
        </p>
      ) : null}

      {status === "RETURNED" && returnComment ? (
        <p className="max-w-sm rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-foreground">
          <span className="font-medium">Returned: </span>
          {returnComment}
        </p>
      ) : null}

      <Dialog open={returnOpen} onOpenChange={setReturnOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Return this sheet</DialogTitle>
            <DialogDescription>
              Tell the teacher what needs fixing — they see this note on the score entry screen.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="return-comment">Note to the teacher</Label>
            <Textarea
              id="return-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Missing marks for 3 students — please complete and resubmit."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReturnOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button
              disabled={pending || comment.trim().length < 5}
              onClick={() => sheetId && run(() => returnSheet(sheetId, comment), () => setReturnOpen(false))}
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              Return to teacher
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
