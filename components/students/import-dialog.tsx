"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { importStudents, type ImportResult } from "@/app/(dashboard)/students/actions";

type ParsedRow = {
  student_id: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string;
  class_name: string;
  guardian_name: string;
  guardian_phone: string;
};

const REQUIRED = ["first_name", "last_name", "gender"] as const;

/** Normalises a header so "First Name", "firstname" and "FIRST_NAME" all match. */
function normaliseHeader(value: string): keyof ParsedRow | null {
  const key = value.toLowerCase().replace(/[^a-z]/g, "");
  const map: Record<string, keyof ParsedRow> = {
    studentid: "student_id",
    id: "student_id",
    admissionno: "student_id",
    firstname: "first_name",
    middlename: "middle_name",
    lastname: "last_name",
    surname: "last_name",
    gender: "gender",
    sex: "gender",
    dateofbirth: "date_of_birth",
    dob: "date_of_birth",
    class: "class_name",
    classname: "class_name",
    guardianname: "guardian_name",
    guardian: "guardian_name",
    guardianphone: "guardian_phone",
    phone: "guardian_phone",
    contact: "guardian_phone",
  };
  return map[key] ?? null;
}

async function parseWorkbook(buffer: ArrayBuffer): Promise<ParsedRow[]> {
  // Loaded on demand — the spreadsheet parser is only needed while importing.
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) return [];

  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: false });
  return raw.map((entry) => {
    const row: ParsedRow = {
      student_id: "",
      first_name: "",
      middle_name: "",
      last_name: "",
      gender: "",
      date_of_birth: "",
      class_name: "",
      guardian_name: "",
      guardian_phone: "",
    };

    for (const [header, value] of Object.entries(entry)) {
      const key = normaliseHeader(header);
      if (!key) continue;
      let text = String(value ?? "").trim();
      if (key === "date_of_birth" && text) {
        const parsedDate = new Date(text);
        if (!Number.isNaN(parsedDate.getTime())) text = parsedDate.toISOString().slice(0, 10);
      }
      row[key] = text;
    }
    return row;
  });
}

export function ImportStudentsDialog() {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function reset() {
    setRows([]);
    setFileName(null);
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setResult(null);
    try {
      const parsed = await parseWorkbook(await file.arrayBuffer());
      setRows(parsed);
      setFileName(file.name);
      if (parsed.length === 0) toast.error("No rows found in that file.");
    } catch {
      toast.error("Could not read that file. Use .xlsx, .xls or .csv.");
      reset();
    } finally {
      setParsing(false);
    }
  }

  const invalid = rows.filter((row) =>
    REQUIRED.some((field) => !String(row[field] ?? "").trim()),
  ).length;

  async function runImport() {
    setImporting(true);
    try {
      const response = await importStudents(rows);
      setResult(response);
      if (response.error) {
        toast.error(response.error);
      } else {
        toast.success(`${response.inserted} students imported.`, {
          description: response.skipped ? `${response.skipped} rows skipped.` : undefined,
        });
        router.refresh();
      }
    } catch {
      toast.error("Import failed. Try again.");
    } finally {
      setImporting(false);
    }
  }

  async function downloadTemplate() {
    const XLSX = await import("xlsx");
    const template = XLSX.utils.json_to_sheet([
      {
        "Student ID": "STU-2026-0001",
        "First name": "Kwame",
        "Middle name": "",
        "Last name": "Mensah",
        Gender: "M",
        "Date of birth": "2011-04-18",
        Class: "JHS 3A",
        "Guardian name": "Mr Mensah",
        "Guardian phone": "0240000000",
      },
    ]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, template, "Students");
    XLSX.writeFile(workbook, "e-mock-students-template.xlsx");
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="h-4 w-4" aria-hidden />
          Import from Excel
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import students from Excel</DialogTitle>
          <DialogDescription>
            Columns: Student ID, First name, Middle name, Last name, Gender, Date of birth, Class,
            Guardian name, Guardian phone. Only names and gender are required — IDs are generated
            when blank.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={inputRef}
              id="student-import-file"
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={onFile}
              className="block w-full max-w-sm cursor-pointer rounded-md border border-border bg-background p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary"
            />
            <Button variant="ghost" size="sm" onClick={downloadTemplate} type="button">
              <FileSpreadsheet className="h-4 w-4" aria-hidden />
              Download template
            </Button>
          </div>

          {parsing ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Reading the file…
            </p>
          ) : null}

          {rows.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm">
                <span className="font-medium">{fileName}</span> — {rows.length} rows found
                {invalid > 0 ? (
                  <span className="text-destructive"> · {invalid} incomplete will be skipped</span>
                ) : null}
              </p>
              <div className="max-h-56 overflow-auto rounded-xl border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-muted text-muted-foreground">
                    <tr>
                      <th className="px-2 py-1.5">First</th>
                      <th className="px-2 py-1.5">Last</th>
                      <th className="px-2 py-1.5">Gender</th>
                      <th className="px-2 py-1.5">DOB</th>
                      <th className="px-2 py-1.5">Class</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 8).map((row, index) => (
                      <tr key={index} className="border-t border-border">
                        <td className="px-2 py-1.5">{row.first_name || "—"}</td>
                        <td className="px-2 py-1.5">{row.last_name || "—"}</td>
                        <td className="px-2 py-1.5">{row.gender || "—"}</td>
                        <td className="px-2 py-1.5">{row.date_of_birth || "—"}</td>
                        <td className="px-2 py-1.5">{row.class_name || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > 8 ? (
                <p className="text-xs text-muted-foreground">
                  Showing the first 8 of {rows.length} rows.
                </p>
              ) : null}
            </div>
          ) : null}

          {result ? (
            result.error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" aria-hidden />
                <AlertTitle>Import problem</AlertTitle>
                <AlertDescription>{result.error}</AlertDescription>
              </Alert>
            ) : (
              <Alert variant="success">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                <AlertTitle>{result.inserted} students imported</AlertTitle>
                <AlertDescription>
                  {result.skipped > 0 ? `${result.skipped} rows skipped. ` : ""}
                  {result.messages.slice(0, 3).join(" ")}
                </AlertDescription>
              </Alert>
            )
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} type="button">
            Close
          </Button>
          <Button
            onClick={runImport}
            disabled={rows.length === 0 || importing || parsing}
            type="button"
          >
            {importing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            {importing ? "Importing…" : `Import ${rows.length || ""} students`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
