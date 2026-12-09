import { ModulePending } from "@/components/module-pending";

export const metadata = { title: "Broadsheet" };

export default function BroadsheetPage() {
  return (
    <ModulePending
      title="Broadsheet (Class Master Sheet)"
      phase={7}
      description="All students × all subjects with totals, aggregates and positions, summary statistics rows, sortable on screen, printable landscape PDF and Excel export."
    />
  );
}
