import Link from "next/link";
import { Construction, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/**
 * Honest empty state for modules delivered by a later phase of the build
 * order (Section 12). Navigation, guards and layout are already live —
 * only the module body is pending.
 */
export function ModulePending({
  title,
  phase,
  description,
}: {
  title: string;
  phase: number;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <Card>
        <CardHeader>
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/20">
            <Construction className="h-6 w-6 text-accent-foreground" />
          </div>
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription>
            This module ships in <strong>Phase {phase}</strong> of the build order.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{description}</p>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/dashboard">
                Back to dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/help">Read the help guides</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
