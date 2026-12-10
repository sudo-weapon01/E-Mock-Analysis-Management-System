"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2, QrCode, RefreshCw, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { issueVerification, revokeVerification } from "@/lib/report-cards/actions";
import type { VerificationRecord } from "@/lib/data/verifications";

export function VerificationControls({
  studentId,
  assessmentId,
  classId,
  verification,
  verifyUrl,
  canIssue,
  canRevoke,
}: {
  studentId: string;
  assessmentId: string;
  classId: string;
  verification: VerificationRecord | null;
  verifyUrl: string | null;
  canIssue: boolean;
  canRevoke: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const active = verification && !verification.isRevoked;

  function issue() {
    startTransition(async () => {
      const result = await issueVerification({ studentId, assessmentId, classId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Verification code issued.");
      router.refresh();
    });
  }

  function revoke() {
    if (!verification) return;
    startTransition(async () => {
      const result = await revokeVerification(verification.id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Code revoked.");
      setConfirmRevoke(false);
      router.refresh();
    });
  }

  async function copyLink() {
    if (!verifyUrl) return;
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      toast.success("Verification link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy — select the code manually.");
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs">
      <QrCode className="h-3.5 w-3.5 text-primary" aria-hidden />
      {active ? (
        <>
          <span className="font-medium">Verification</span>
          <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px]">
            {verification!.code}
          </code>
          <Badge variant="success" className="gap-1 text-[10px]">
            Active
          </Badge>
          <Button variant="ghost" size="sm" className="h-6 px-1.5" onClick={copyLink}>
            {copied ? <Check className="h-3 w-3" aria-hidden /> : <Copy className="h-3 w-3" aria-hidden />}
            Link
          </Button>
          {canIssue ? (
            <Button variant="ghost" size="sm" className="h-6 px-1.5" onClick={issue} disabled={pending}>
              {pending ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : <RefreshCw className="h-3 w-3" aria-hidden />}
              Refresh
            </Button>
          ) : null}
          {canRevoke ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-1.5 text-destructive hover:text-destructive"
              onClick={() => setConfirmRevoke(true)}
              disabled={pending}
            >
              <ShieldOff className="h-3 w-3" aria-hidden /> Revoke
            </Button>
          ) : null}
        </>
      ) : (
        <>
          <span className="text-muted-foreground">
            {verification?.isRevoked
              ? "The verification code for this card was revoked."
              : "No verification code yet — the QR block stays empty until one is issued."}
          </span>
          {canIssue ? (
            <Button size="sm" className="h-7" onClick={issue} disabled={pending}>
              {pending ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : <QrCode className="h-3 w-3" aria-hidden />}
              Issue code
            </Button>
          ) : null}
        </>
      )}

      <AlertDialog open={confirmRevoke} onOpenChange={setConfirmRevoke}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke this verification code?</AlertDialogTitle>
            <AlertDialogDescription>
              Anyone who checks the code afterwards will see that the report card is no longer valid.
              You can issue a new code at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={pending}
              onClick={(event) => {
                event.preventDefault();
                revoke();
              }}
            >
              Revoke code
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
