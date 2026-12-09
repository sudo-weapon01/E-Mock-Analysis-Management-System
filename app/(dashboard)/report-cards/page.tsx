import { ModulePending } from "@/components/module-pending";

export const metadata = { title: "Report Cards" };

export default function ReportCardsPage() {
  return (
    <ModulePending
      title="Report Cards"
      phase={8}
      description="Neatly designed A4 report cards with passport photo, signature, school stamp and QR verification — single student or bulk class PDF generation once all score sheets are approved."
    />
  );
}
