import { ModulePending } from "@/components/module-pending";

export const metadata = { title: "Analysis" };

export default function AnalysisPage() {
  return (
    <ModulePending
      title="Results & Grades Analysis"
      phase={10}
      description="Per-class and per-subject statistics (highest, lowest, mean, median, standard deviation, pass rate), grade distribution matrices, paper component analysis, gender comparison and PDF/Excel export."
    />
  );
}
