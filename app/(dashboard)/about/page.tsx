import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, Phone, MessageCircle, Infinity as InfinityIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "About" };

const APP_VERSION = "0.1.0 (Phase 1)";
const DEVELOPER_PHONE = "+233 00 000 0000"; // placeholder — replace before launch

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <GraduationCap className="h-7 w-7" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">E-Mock Analysis</h1>
          <p className="text-sm text-muted-foreground">
            Analysis &amp; Report Card Management System
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <InfinityIcon className="h-5 w-5 text-primary" /> No renewal / no expiry: lifetime
            licence
          </CardTitle>
          <CardDescription>Better Analysis… Brighter Future! Version {APP_VERSION}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            A complete SBA and Mock exam analysis solution for Ghanaian Basic/JHS schools (adaptable
            to SHS): score entry with paper components, approval workflows, broadsheets, BECE-style
            report cards with QR verification, deep performance analytics and predictive tracking —
            all multi-school with strict data isolation.
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="gold">Accurate Results</Badge>
            <Badge variant="gold">Save Time</Badge>
            <Badge variant="gold">Improve Performance</Badge>
            <Badge variant="gold">Easy to Use</Badge>
          </div>
          <div className="space-y-2 rounded-2xl border p-4">
            <p className="flex items-center gap-2 font-medium text-foreground">
              <Phone className="h-4 w-4 text-primary" /> Developer contact: {DEVELOPER_PHONE}
            </p>
            <p className="flex items-center gap-2 font-medium text-foreground">
              <MessageCircle className="h-4 w-4 text-green-600" /> Call / WhatsApp:{" "}
              {DEVELOPER_PHONE}
            </p>
          </div>
          <div className="flex gap-4">
            <Link href="/privacy" className="text-primary underline underline-offset-2">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-primary underline underline-offset-2">
              Terms of Use
            </Link>
            <Link href="/verify" className="text-primary underline underline-offset-2">
              Verify a Report
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
