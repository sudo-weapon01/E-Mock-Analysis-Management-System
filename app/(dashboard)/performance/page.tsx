import { ModulePending } from "@/components/module-pending";

export const metadata = { title: "Performance" };

export default function PerformancePage() {
  return (
    <ModulePending
      title="Subject Teacher Performance"
      phase={10}
      description="Per-teacher mean scores, pass rates, grade distributions, teacher ranking by subject, submission punctuality and trends across assessments."
    />
  );
}
