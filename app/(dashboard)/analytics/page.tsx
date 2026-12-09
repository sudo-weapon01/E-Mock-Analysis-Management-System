import { ModulePending } from "@/components/module-pending";

export const metadata = { title: "Analytics" };

export default function AnalyticsPage() {
  return (
    <ModulePending
      title="Predictive Analytics & Performance Tracking"
      phase={11}
      description="Student trend lines across assessments, most improved / declining lists, predicted BECE aggregates with confidence indicators and at-risk student flags — clearly labelled as estimates."
    />
  );
}
