"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CheckCircle2, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  createAcademicYear,
  createTerm,
  setCurrentAcademicYear,
  setCurrentTerm,
  type ManageState,
} from "@/app/(dashboard)/settings/manage-actions";

const initialState: ManageState = { error: null };

export interface YearRow {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
}

export interface TermRow {
  id: string;
  name: string;
  academic_year_id: string;
  year_name: string;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
}

export function AcademicPanel({
  years,
  terms,
  canEdit,
}: {
  years: YearRow[];
  terms: TermRow[];
  canEdit: boolean;
}) {
  const [yearState, yearAction, yearPending] = useActionState(createAcademicYear, initialState);
  const [termState, termAction, termPending] = useActionState(createTerm, initialState);
  const [pending, startTransition] = useTransition();
  const [termYear, setTermYear] = useState(
    years.find((year) => year.is_current)?.id ?? years[0]?.id ?? "",
  );
  const router = useRouter();

  useEffect(() => {
    if (yearState.message) {
      toast.success(yearState.message);
      router.refresh();
    }
  }, [yearState, router]);

  useEffect(() => {
    if (termState.message) {
      toast.success(termState.message);
      router.refresh();
    }
  }, [termState, router]);

  function makeCurrentYear(id: string) {
    startTransition(async () => {
      const result = await setCurrentAcademicYear(id);
      if (result.error) toast.error(result.error);
      else {
        toast.success(result.message ?? "Updated.");
        router.refresh();
      }
    });
  }

  function makeCurrentTerm(id: string) {
    startTransition(async () => {
      const result = await setCurrentTerm(id);
      if (result.error) toast.error(result.error);
      else {
        toast.success(result.message ?? "Updated.");
        router.refresh();
      }
    });
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden /> Academic years
          </CardTitle>
          <CardDescription>
            One year is current — new assessments and terms are created under it.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="divide-y divide-border rounded-xl border border-border">
            {years.map((year) => (
              <li
                key={year.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
              >
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {year.name}
                    {year.is_current ? <Badge variant="success">Current</Badge> : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {year.start_date ?? "—"} → {year.end_date ?? "—"}
                  </p>
                </div>
                {canEdit && !year.is_current ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() => makeCurrentYear(year.id)}
                  >
                    Set current
                  </Button>
                ) : null}
              </li>
            ))}
            {years.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                No academic year yet — add the first one below.
              </li>
            ) : null}
          </ul>

          {canEdit ? (
            <form
              action={yearAction}
              className="space-y-3 rounded-xl border border-dashed border-border p-3"
            >
              <p className="text-sm font-medium">Add an academic year</p>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="year-name" className="text-xs">
                    Name
                  </Label>
                  <Input id="year-name" name="name" placeholder="2027/2028" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="year-start" className="text-xs">
                    Starts
                  </Label>
                  <Input id="year-start" name="start_date" type="date" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="year-end" className="text-xs">
                    Ends
                  </Label>
                  <Input id="year-end" name="end_date" type="date" required />
                </div>
              </div>
              {yearState.error ? (
                <Alert variant="destructive" className="py-2">
                  <AlertDescription className="text-xs">{yearState.error}</AlertDescription>
                </Alert>
              ) : null}
              <Button type="submit" size="sm" disabled={yearPending}>
                {yearPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                ) : (
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                )}
                Add year
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden /> Terms
          </CardTitle>
          <CardDescription>
            The current term drives which assessment scores are entered.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="divide-y divide-border rounded-xl border border-border">
            {terms.map((term) => (
              <li
                key={term.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
              >
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {term.year_name} · {term.name}
                    {term.is_current ? <Badge variant="success">Current</Badge> : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {term.start_date ?? "—"} → {term.end_date ?? "—"}
                  </p>
                </div>
                {canEdit && !term.is_current ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() => makeCurrentTerm(term.id)}
                  >
                    Set current
                  </Button>
                ) : null}
              </li>
            ))}
            {terms.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                No terms yet — add Term 1, 2 and 3 for the current year.
              </li>
            ) : null}
          </ul>

          {canEdit && years.length > 0 ? (
            <form
              action={termAction}
              className="space-y-3 rounded-xl border border-dashed border-border p-3"
            >
              <p className="text-sm font-medium">Add a term</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="term-year" className="text-xs">
                    Academic year
                  </Label>
                  <Select name="academic_year_id" value={termYear} onValueChange={setTermYear}>
                    <SelectTrigger id="term-year">
                      <SelectValue placeholder="Choose year" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((year) => (
                        <SelectItem key={year.id} value={year.id}>
                          {year.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="term-name" className="text-xs">
                    Term
                  </Label>
                  <Select name="name" defaultValue="Term 1">
                    <SelectTrigger id="term-name">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Term 1">Term 1</SelectItem>
                      <SelectItem value="Term 2">Term 2</SelectItem>
                      <SelectItem value="Term 3">Term 3</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="term-start" className="text-xs">
                    Starts
                  </Label>
                  <Input id="term-start" name="start_date" type="date" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="term-end" className="text-xs">
                    Ends
                  </Label>
                  <Input id="term-end" name="end_date" type="date" required />
                </div>
              </div>
              {termState.error ? (
                <Alert variant="destructive" className="py-2">
                  <AlertDescription className="text-xs">{termState.error}</AlertDescription>
                </Alert>
              ) : null}
              <Button type="submit" size="sm" disabled={termPending}>
                {termPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                ) : (
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                )}
                Add term
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
