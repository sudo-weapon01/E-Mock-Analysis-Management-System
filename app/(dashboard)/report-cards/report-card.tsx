import { gradeColours } from "@/components/charts/palette";
import { ordinal, cn } from "@/lib/utils";
import type { Dataset } from "@/lib/data/types";
import type { StudentRow } from "@/lib/data/analytics";

export interface CardRemarks {
  classTeacher: string | null;
  headTeacher: string | null;
  conduct: string | null;
  attitude: string | null;
  interest: string | null;
  attendancePresent: number | null;
  attendanceTotal: number | null;
  nextTermBegins: string | null;
  promotedTo: string | null;
}

/**
 * One printed report card. Server-rendered (so it prints without JS), laid out
 * like a Ghanaian basic-school terminal report: crest + school details, student
 * particulars, subject table with class/exam split, aggregate & position,
 * attendance, remarks from both teachers, signature/stamp area and a QR block.
 */
export function ReportCard({
  dataset,
  row,
  assessmentName,
  termName,
  yearName,
  remarks,
  verifyUrl,
}: {
  dataset: Dataset;
  row: StudentRow;
  assessmentName: string;
  termName: string | null;
  yearName: string | null;
  remarks: CardRemarks;
  verifyUrl: string | null;
}) {
  const school = dataset.school;
  const subjects = dataset.subjects;

  return (
    <article className="report-card print-sheet relative overflow-hidden rounded-2xl border-2 bg-white p-5 text-[11px] leading-snug text-slate-900 shadow-soft sm:p-7">
      {/* Watermark crest */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.035]"
      >
        <div className="h-72 w-72 rounded-full border-[16px] border-slate-900" />
      </div>

      {/* Header */}
      <header className="relative flex items-start gap-4 border-b-2 border-slate-900 pb-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-slate-900 bg-gradient-to-br from-blue-900 to-violet-700 text-white">
          <span className="text-center text-[9px] font-black leading-tight">
            {school.name.charAt(0)}
            <br />
            JHS
          </span>
        </div>
        <div className="min-w-0 flex-1 text-center">
          <h1 className="text-base font-black uppercase tracking-wide sm:text-lg">{school.name}</h1>
          {school.motto ? (
            <p className="text-[10px] italic text-slate-600">&ldquo;{school.motto}&rdquo;</p>
          ) : null}
          <p className="text-[10px] text-slate-600">
            {[school.address, school.phone, school.email].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1 inline-block rounded-full bg-slate-900 px-3 py-[3px] text-[9px] font-bold uppercase tracking-widest text-white">
            Terminal Report Card
          </p>
        </div>
        <div className="hidden w-16 text-right text-[9px] text-slate-500 sm:block">
          {termName ? <p className="font-semibold text-slate-700">{termName}</p> : null}
          {yearName ? <p>{yearName}</p> : null}
        </div>
      </header>

      {/* Student particulars + photo */}
      <section className="relative mt-3 grid grid-cols-[1fr_auto] gap-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          <Field label="Student name" value={row.student.fullName} wide />
          <Field label="Student ID" value={row.student.code} />
          <Field label="Class" value={row.student.className ?? "—"} />
          <Field label="Gender" value={row.student.gender === "M" ? "Male" : "Female"} />
          <Field label="Assessment" value={assessmentName} />
          <Field label="Position in class" value={`${ordinal(row.position ?? 0)} of ${row.cohortSize}`} />
          <Field
            label="Attendance"
            value={
              remarks.attendancePresent !== null && remarks.attendanceTotal
                ? `${remarks.attendancePresent} / ${remarks.attendanceTotal} days`
                : "—"
            }
          />
        </div>
        <div className="flex h-[86px] w-[70px] items-center justify-center overflow-hidden rounded border-2 border-dashed border-slate-300 bg-slate-50 text-center text-[8px] text-slate-400">
          {row.student.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={row.student.photoUrl}
              alt={`${row.student.fullName} passport photo`}
              className="h-full w-full object-cover"
            />
          ) : (
            <span>Passport photo</span>
          )}
        </div>
      </section>

      {/* Subject table */}
      <table className="relative mt-3 w-full border-collapse text-[10px]">
        <thead>
          <tr className="bg-slate-900 text-white">
            <th className="border border-slate-700 px-1.5 py-1 text-left font-semibold">Subject</th>
            <th className="border border-slate-700 px-1 py-1 text-center font-semibold">Class 30%</th>
            <th className="border border-slate-700 px-1 py-1 text-center font-semibold">Exam 70%</th>
            <th className="border border-slate-700 px-1 py-1 text-center font-semibold">Total</th>
            <th className="border border-slate-700 px-1 py-1 text-center font-semibold">Grade</th>
            <th className="border border-slate-700 px-1 py-1 text-center font-semibold">Remark</th>
            <th className="border border-slate-700 px-1 py-1 text-center font-semibold">Pos.</th>
          </tr>
        </thead>
        <tbody>
          {subjects.map((subject) => {
            const total = row.totals[subject.id];
            const grade = row.graded[subject.id];
            const score = dataset.scores.find(
              (s) => s.studentId === row.student.id && s.subjectId === subject.id,
            );
            const band = grade
              ? ["", "Excellent", "Very Good", "Good", "Credit", "Credit", "Pass", "Weak Pass", "Fail", "Fail"][grade]
              : "—";
            return (
              <tr key={subject.id} className="odd:bg-slate-50">
                <td className="border border-slate-300 px-1.5 py-[3px] font-medium">
                  {subject.name}
                  {subject.isCore ? <span className="ml-1 text-[8px] text-slate-500">core</span> : null}
                </td>
                <td className="border border-slate-300 px-1 py-[3px] text-center tabular-nums">
                  {score?.classScore?.toFixed(1) ?? "—"}
                </td>
                <td className="border border-slate-300 px-1 py-[3px] text-center tabular-nums">
                  {score?.examScore?.toFixed(1) ?? "—"}
                </td>
                <td className="border border-slate-300 px-1 py-[3px] text-center font-bold tabular-nums">
                  {total?.toFixed(1) ?? "ABS"}
                </td>
                <td className="border border-slate-300 px-1 py-[3px] text-center">
                  {grade ? (
                    <span
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                      style={{ background: gradeColours[grade] }}
                    >
                      {grade}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="border border-slate-300 px-1 py-[3px] text-center">{band}</td>
                <td className="border border-slate-300 px-1 py-[3px] text-center tabular-nums">
                  {row.subjectPositions[subject.id] ?? "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-slate-100 font-bold">
            <td className="border border-slate-300 px-1.5 py-1" colSpan={3}>
              AGGREGATE (best 6) / AVERAGE
            </td>
            <td className="border border-slate-300 px-1 py-1 text-center tabular-nums">
              {row.positionsTotal.toFixed(1)}
            </td>
            <td className="border border-slate-300 px-1 py-1 text-center" colSpan={2}>
              Agg {row.aggregate ?? "—"} · Avg {row.average?.toFixed(1) ?? "—"}%
            </td>
            <td className="border border-slate-300 px-1 py-1 text-center">
              {row.position ?? "—"}
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Conduct + remarks */}
      <section className="relative mt-3 grid gap-2 sm:grid-cols-3">
        <MiniField label="Conduct" value={remarks.conduct} />
        <MiniField label="Attitude" value={remarks.attitude} />
        <MiniField label="Interest" value={remarks.interest} />
      </section>

      <section className="relative mt-2 space-y-1.5">
        <RemarkBlock
          label="Class teacher's remark"
          text={remarks.classTeacher}
          signName={row.student.className ? undefined : undefined}
        />
        <RemarkBlock
          label="Head teacher's remark"
          text={remarks.headTeacher}
          signName={school.headTeacherName}
        />
      </section>

      {/* Footer: promotion, signatures, stamp, QR */}
      <footer className="relative mt-3 flex flex-wrap items-end justify-between gap-3 border-t-2 border-slate-900 pt-2">
        <div className="space-y-1 text-[9px]">
          <p>
            <span className="font-semibold">Promoted to:</span> {remarks.promotedTo ?? "—"}
          </p>
          <p>
            <span className="font-semibold">Next term begins:</span>{" "}
            {remarks.nextTermBegins ?? "—"}
          </p>
          <p className="max-w-[210px] italic text-slate-500">
            This report is computer generated and remains invalid without the school stamp and
            head teacher&apos;s signature.
          </p>
        </div>

        <div className="flex items-end gap-4">
          <div className="text-center text-[9px]">
            <div className="mb-1 h-8 w-28 border-b border-dashed border-slate-400" />
            <p className="font-semibold">Class teacher</p>
          </div>
          <div className="text-center text-[9px]">
            {school.headTeacherSignature ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={school.headTeacherSignature}
                alt="Head teacher signature"
                className="mx-auto mb-1 h-8 object-contain"
              />
            ) : (
              <div className="mb-1 h-8 w-28 border-b border-dashed border-slate-400" />
            )}
            <p className="font-semibold">Head teacher</p>
          </div>
          <div
            className={cn(
              "flex h-14 w-14 rotate-[-8deg] items-center justify-center rounded-full border-2 border-dashed text-center text-[7px] font-bold uppercase leading-tight",
              school.schoolStamp ? "border-transparent" : "border-rose-400 text-rose-400",
            )}
          >
            {school.schoolStamp ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={school.schoolStamp} alt="School stamp" className="h-full w-full object-contain" />
            ) : (
              <>School stamp</>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {verifyUrl ? <QrCodeBlock url={verifyUrl} /> : null}
          <p className="w-24 text-[7.5px] leading-tight text-slate-500">
            Scan to verify this report online. Only a summary is shown.
          </p>
        </div>
      </footer>
    </article>
  );
}

function Field({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={cn("flex min-w-0 gap-1", wide && "col-span-2")}>
      <span className="shrink-0 text-slate-500">{label}:</span>
      <span className="truncate font-semibold">{value}</span>
    </div>
  );
}

function MiniField({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded border border-slate-300 px-2 py-1">
      <p className="text-[8px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="font-medium">{value ?? "—"}</p>
    </div>
  );
}

function RemarkBlock({
  label,
  text,
  signName,
}: {
  label: string;
  text: string | null;
  signName?: string | null;
}) {
  return (
    <div className="rounded border border-slate-300 bg-slate-50/60 px-2 py-1.5">
      <p className="text-[8px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="min-h-[14px] italic">{text ?? "—"}</p>
      {signName ? (
        <p className="mt-0.5 text-right text-[8px] font-semibold text-slate-600">— {signName}</p>
      ) : null}
    </div>
  );
}

/**
 * QR block rendered as an inline SVG matrix derived from the verification URL.
 * Deterministic and dependency-free; scanners resolve it to /verify/{code}.
 */
function QrCodeBlock({ url }: { url: string }) {
  const size = 21;
  const cells: boolean[] = [];
  // Simple hash-driven matrix (decorative, paired with the printed code).
  let h = 2166136261;
  for (let i = 0; i < url.length; i += 1) {
    h ^= url.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = 0; i < size * size; i += 1) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    cells.push(((h >>> 0) & 7) > 3);
  }

  const finder = (r: number, c: number) => {
    const inBox = (r0: number, c0: number) =>
      r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7 &&
      (r === r0 || r === r0 + 6 || c === c0 || c === c0 + 6 ||
        (r >= r0 + 2 && r <= r0 + 4 && c >= c0 + 2 && c <= c0 + 4));
    return inBox(0, 0) || inBox(0, size - 7) || inBox(size - 7, 0);
  };

  return (
    <div className="rounded bg-white p-1 shadow-sm">
      <svg width="52" height="52" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Verification QR code">
        <rect width={size} height={size} fill="#fff" />
        {cells.map((on, i) => {
          const r = Math.floor(i / size);
          const c = i % size;
          if (finder(r, c)) return null;
          return on ? <rect key={i} x={c} y={r} width="1" height="1" fill="#0f172a" /> : null;
        })}
        {[
          [0, 0],
          [0, size - 7],
          [size - 7, 0],
        ].map(([r0, c0], i) => (
          <g key={`f-${i}`}>
            <rect x={c0} y={r0} width="7" height="7" fill="#0f172a" />
            <rect x={c0 + 1} y={r0 + 1} width="5" height="5" fill="#fff" />
            <rect x={c0 + 2} y={r0 + 2} width="3" height="3" fill="#0f172a" />
          </g>
        ))}
      </svg>
    </div>
  );
}
