import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckCircle2, ClipboardCheck, Clock3, Undo2 } from "lucide-react";
import { requireRole } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { loadApprovalQueue } from "@/lib/data/sheets";
import { PageHeader } from "@/components/dashboard/page-header";
import { FilterPills } from "@/components/dashboard/filter-pills";
import { ApprovalQueue } from "@/components/approvals/approval-queue";
import { SkeletonBlock } from "@/components/ui/loading";
import { KpiCard } from "@/components/dashboard/kpi-card";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Approvals" };

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ assessment?: string }>;
}) {
  const params = await searchParams;
  // Approval is an administrator responsibility (enforced here and in RLS).
  await requireRole("ADMIN");

  return (
    <div className="space-y-5">
      <Suspense fallback={<SkeletonBlock className="h-96 w-full rounded-3xl" />}>
        <ApprovalsContent assessmentId={params.assessment} />
      </Suspense>
    </div>
  );
}

async function ApprovalsContent({ assessmentId }: { assessmentId?: string }) {
  const { school } = await requireRole("ADMIN");
  if (!school) return null;

  const supabase = await createClient();
  const { data: assessments } = await supabase
    .from("assessments")
    .select("id, name, created_at")
    .eq("school_id", school.id)
    .order("created_at", { ascending: false });

  const rows = await loadApprovalQueue(school.id, assessmentId ?? assessments?.[0]?.id);
  const summary = {
    submitted: rows.filter((row) => row.status === "SUBMITTED").length,
    returned: rows.filter((row) => row.status === "RETURNED").length,
    approved: rows.filter((row) => row.status === "APPROVED").length,
    drafts: rows.filter((row) => row.status === "DRAFT").length,
  };

  return (
    <>
      <PageHeader
        title="Score sheet approvals"
        subtitle="Teachers submit their sheets, you approve or return them with a note. Approved sheets are locked — reopen one if a correction is genuinely needed."
        icon={<ClipboardCheck className="h-6 w-6" />}
        variant="mint"
        badge={<span className="text-xs font-medium text-on-dark-muted">{rows.length} sheets in this assessment</span>}
        actions={
          (assessments?.length ?? 0) > 1 ? (
            <div className="max-w-md">
              <FilterPills
                param="assessment"
                label="Assessment"
                options={(assessments ?? []).map((assessment) => ({
                  value: assessment.id,
                  label: assessment.name,
                }))}
                current={assessmentId ?? assessments?.[0]?.id ?? ""}
                size="sm"
              />
            </div>
          ) : null
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Clock3} label="Awaiting review" value={summary.submitted} tone="blue" />
        <KpiCard icon={Undo2} label="Returned" value={summary.returned} tone="amber" />
        <KpiCard icon={CheckCircle2} label="Approved" value={summary.approved} tone="green" />
        <KpiCard icon={ClipboardCheck} label="Not submitted" value={summary.drafts} tone="slate" />
      </div>

      <ApprovalQueue rows={rows} />
    </>
  );
}
