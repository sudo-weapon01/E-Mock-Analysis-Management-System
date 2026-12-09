import { ModulePending } from "@/components/module-pending";

export const metadata = { title: "Results" };

export default function ResultsPage() {
  return (
    <ModulePending
      title="Results (Score Entry)"
      phase={5}
      description="Spreadsheet-style score entry with paper components, live total/grade computation, keyboard navigation, offline autosave, Excel import/export and the submit-for-approval workflow."
    />
  );
}
