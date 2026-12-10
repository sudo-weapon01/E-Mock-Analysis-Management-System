import { NextResponse, type NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { requireSession } from "@/lib/auth/guards";
import { loadResultsDataset } from "@/lib/data/results";
import { loadVerifications } from "@/lib/data/verifications";
import { buildCards } from "@/lib/report-cards/build-cards";
import { storageImageDataUri, verificationUrl } from "@/lib/report-cards/assets";
import { ReportCardsPdf, type PdfCard, type PdfSchool } from "@/lib/report-cards/pdf-document";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CARDS = 60;

/**
 * Streams a real PDF for one report card, or a whole class (`all=1`).
 * Embeds the passport photo, logo, signature, stamp and the QR code of the
 * issued verification (when one exists).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("class");
  const assessmentId = searchParams.get("assessment");
  const studentId = searchParams.get("student");
  const all = searchParams.get("all") === "1";

  if (!classId || !assessmentId) {
    return NextResponse.json({ error: "class and assessment are required" }, { status: 400 });
  }

  const { school } = await requireSession();
  if (!school) return NextResponse.json({ error: "No school linked to this account" }, { status: 403 });

  const dataset = await loadResultsDataset();
  if (dataset.source !== "live") {
    return NextResponse.json(
      { error: "PDF report cards need live results — this school has no recorded scores yet." },
      { status: 409 },
    );
  }

  const assessment = dataset.assessments.find((entry) => entry.id === assessmentId);
  const cls = dataset.classes.find((entry) => entry.id === classId);
  if (!assessment || !cls) {
    return NextResponse.json({ error: "Class or assessment not found" }, { status: 404 });
  }

  const cards = buildCards(dataset, cls.id, assessment.id);
  const selected = all
    ? cards.slice(0, MAX_CARDS)
    : cards.filter((card) => card.row.student.id === studentId).slice(0, 1);

  if (selected.length === 0) {
    return NextResponse.json({ error: "No report card data for that selection" }, { status: 404 });
  }

  const verifications = await loadVerifications(school.id, assessment.id);

  const [logo, signature, stamp] = await Promise.all([
    storageImageDataUri("school-assets", dataset.school.logo),
    storageImageDataUri("school-assets", dataset.school.headTeacherSignature),
    storageImageDataUri("school-assets", dataset.school.schoolStamp),
  ]);

  const pdfSchool: PdfSchool = {
    name: dataset.school.name,
    motto: dataset.school.motto,
    address: dataset.school.address,
    phone: dataset.school.phone,
    email: dataset.school.email,
    region: dataset.school.region,
    district: dataset.school.district,
    headTeacherName: dataset.school.headTeacherName,
    logo,
    signature,
    stamp,
  };

  const pdfCards: PdfCard[] = await Promise.all(
    selected.map(async (card) => {
      const verification = verifications.get(card.row.student.id);
      const activeCode = verification && !verification.isRevoked ? verification.code : null;
      const qr = activeCode
        ? await QRCode.toDataURL(verificationUrl(activeCode), { margin: 0, width: 240 })
        : null;

      return {
        student: {
          name: card.row.student.fullName,
          code: card.row.student.code,
          className: card.row.student.className ?? cls.name,
          gender: card.row.student.gender,
          photo: await storageImageDataUri("student-photos", card.row.student.photoUrl),
        },
        assessmentName: assessment.name,
        termName: assessment.termName,
        yearName: assessment.yearName,
        card,
        qr,
        verifyCode: activeCode,
      };
    }),
  );

  const buffer = await renderToBuffer(
    ReportCardsPdf({
      school: pdfSchool,
      cards: pdfCards,
      generatedAt: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    }),
  );

  const filename = all
    ? `${cls.name.replace(/\s+/g, "-")}-${assessment.name.replace(/\s+/g, "-")}-report-cards.pdf`
    : `${selected[0].row.student.code}-report-card.pdf`;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
