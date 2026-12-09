import { ModulePending } from "@/components/module-pending";

export const metadata = { title: "Rankings" };

export default function RankingsPage() {
  return (
    <ModulePending
      title="Rankings"
      phase={7}
      description="Aggregate, raw score and subject rankings with proper tie handling (1st, 2nd, 2nd, 4th), top-3 badges, printable and exportable to PDF/Excel."
    />
  );
}
