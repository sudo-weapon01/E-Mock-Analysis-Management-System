/* eslint-disable jsx-a11y/alt-text -- @react-pdf <Image> renders into a PDF and has no alt attribute */
import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer";
import type { CardData } from "@/lib/report-cards/build-cards";

export interface PdfSchool {
  name: string;
  motto: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  region: string | null;
  district: string | null;
  headTeacherName: string | null;
  logo: string | null;
  signature: string | null;
  stamp: string | null;
}

export interface PdfCard {
  student: { name: string; code: string; className: string; gender: string; photo: string | null };
  assessmentName: string;
  termName: string | null;
  yearName: string | null;
  card: CardData;
  qr: string | null;
  verifyCode: string | null;
}

const COLORS = {
  navy: "#1E3A8A",
  blue: "#2563EB",
  gold: "#FACC15",
  ink: "#0f172a",
  muted: "#64748b",
  line: "#cbd5e1",
  soft: "#f1f5f9",
};

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 8.5, color: COLORS.ink, fontFamily: "Helvetica" },
  header: { flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: 2, borderBottomColor: COLORS.navy, paddingBottom: 8 },
  logo: { width: 48, height: 48, objectFit: "contain" },
  schoolName: { fontSize: 15, fontFamily: "Helvetica-Bold", color: COLORS.navy },
  schoolMeta: { fontSize: 7.5, color: COLORS.muted, marginTop: 1 },
  title: { marginTop: 8, backgroundColor: COLORS.navy, color: "#ffffff", paddingVertical: 4, textAlign: "center", fontSize: 9.5, fontFamily: "Helvetica-Bold", letterSpacing: 0.6 },
  studentBlock: { flexDirection: "row", gap: 10, marginTop: 8 },
  photo: { width: 58, height: 68, borderWidth: 1, borderColor: COLORS.line, objectFit: "cover" },
  photoEmpty: { width: 58, height: 68, borderWidth: 1, borderColor: COLORS.line, alignItems: "center", justifyContent: "center" },
  infoGrid: { flex: 1, flexDirection: "row", flexWrap: "wrap" },
  infoCell: { width: "50%", flexDirection: "row", marginBottom: 2 },
  infoLabel: { width: 62, color: COLORS.muted },
  infoValue: { flex: 1, fontFamily: "Helvetica-Bold" },
  table: { marginTop: 8, borderWidth: 1, borderColor: COLORS.line },
  tableHead: { flexDirection: "row", backgroundColor: COLORS.soft, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  th: { paddingVertical: 3, paddingHorizontal: 3, fontFamily: "Helvetica-Bold", fontSize: 7.5 },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: COLORS.line, alignItems: "center" },
  td: { paddingVertical: 2.6, paddingHorizontal: 3, fontSize: 8 },
  summaryRow: { flexDirection: "row", gap: 6, marginTop: 8 },
  summaryBox: { flex: 1, borderWidth: 1, borderColor: COLORS.line, borderRadius: 3, padding: 5, alignItems: "center" },
  summaryLabel: { fontSize: 6.5, color: COLORS.muted, textTransform: "uppercase", letterSpacing: 0.4 },
  summaryValue: { fontSize: 12, fontFamily: "Helvetica-Bold", color: COLORS.navy, marginTop: 1 },
  section: { marginTop: 8 },
  sectionTitle: { fontSize: 8, fontFamily: "Helvetica-Bold", color: COLORS.navy, marginBottom: 2 },
  remarkRow: { flexDirection: "row", gap: 6 },
  remarkBox: { flex: 1, borderWidth: 1, borderColor: COLORS.line, padding: 5, minHeight: 34 },
  remarkWho: { fontSize: 6.5, color: COLORS.muted, textTransform: "uppercase", marginBottom: 1.5 },
  footer: { marginTop: 10, flexDirection: "row", alignItems: "flex-end", gap: 10 },
  signBlock: { flex: 1, alignItems: "center" },
  signImage: { width: 90, height: 30, objectFit: "contain" },
  stampImage: { width: 54, height: 54, objectFit: "contain" },
  signLine: { borderTopWidth: 0.8, borderTopColor: COLORS.ink, width: 120, marginTop: 2, paddingTop: 1.5, fontSize: 6.5, textAlign: "center" },
  qrBox: { alignItems: "center", width: 76 },
  qr: { width: 54, height: 54 },
  qrText: { fontSize: 5.6, color: COLORS.muted, textAlign: "center", marginTop: 1.5 },
  footnote: { marginTop: 6, fontSize: 5.8, color: COLORS.muted, textAlign: "center", borderTopWidth: 0.5, borderTopColor: COLORS.line, paddingTop: 3 },
});

export function ReportCardsPdf({
  school,
  cards,
  generatedAt,
}: {
  school: PdfSchool;
  cards: PdfCard[];
  generatedAt: string;
}) {
  return (
    <Document
      title={`${school.name} — report cards`}
      author={school.name}
      subject="Terminal report cards"
    >
      {cards.map((card) => (
        <Page key={card.student.code} size="A4" style={styles.page}>
          {/* Header */}
          <View style={styles.header}>
            {school.logo ? <Image style={styles.logo} src={school.logo} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.schoolName}>{school.name}</Text>
              {school.motto ? <Text style={styles.schoolMeta}>{school.motto}</Text> : null}
              <Text style={styles.schoolMeta}>
                {[school.address, school.region, school.district].filter(Boolean).join(" · ")}
              </Text>
              <Text style={styles.schoolMeta}>
                {[school.phone && `Tel ${school.phone}`, school.email].filter(Boolean).join(" · ")}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontSize: 7, color: COLORS.muted }}>Issued</Text>
              <Text style={{ fontSize: 8, fontFamily: "Helvetica-Bold" }}>{generatedAt}</Text>
            </View>
          </View>

          <Text style={styles.title}>TERMINAL REPORT CARD</Text>

          {/* Student block */}
          <View style={styles.studentBlock}>
            {card.student.photo ? (
              <Image style={styles.photo} src={card.student.photo} />
            ) : (
              <View style={styles.photoEmpty}>
                <Text style={{ fontSize: 6, color: COLORS.muted }}>NO PHOTO</Text>
              </View>
            )}
            <View style={styles.infoGrid}>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Name</Text>
                <Text style={styles.infoValue}>{card.student.name}</Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Student ID</Text>
                <Text style={styles.infoValue}>{card.student.code}</Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Class</Text>
                <Text style={styles.infoValue}>{card.student.className}</Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Gender</Text>
                <Text style={styles.infoValue}>{card.student.gender === "F" ? "Female" : "Male"}</Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Assessment</Text>
                <Text style={styles.infoValue}>{card.assessmentName}</Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Term</Text>
                <Text style={styles.infoValue}>
                  {[card.termName, card.yearName].filter(Boolean).join(" · ") || "—"}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Attendance</Text>
                <Text style={styles.infoValue}>
                  {card.card.remarks.attendancePresent !== null
                    ? `${card.card.remarks.attendancePresent}/${card.card.remarks.attendanceTotal ?? "—"}`
                    : "—"}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Conduct</Text>
                <Text style={styles.infoValue}>{card.card.remarks.conduct ?? "—"}</Text>
              </View>
            </View>
          </View>

          {/* Subjects */}
          <View style={styles.table}>
            <View style={styles.tableHead}>
              <Text style={[styles.th, { width: "34%" }]}>Subject</Text>
              <Text style={[styles.th, { width: "11%", textAlign: "right" }]}>Class (30%)</Text>
              <Text style={[styles.th, { width: "11%", textAlign: "right" }]}>Exam (70%)</Text>
              <Text style={[styles.th, { width: "11%", textAlign: "right" }]}>Total</Text>
              <Text style={[styles.th, { width: "9%", textAlign: "center" }]}>Grade</Text>
              <Text style={[styles.th, { width: "10%", textAlign: "center" }]}>Pos.</Text>
              <Text style={[styles.th, { width: "14%" }]}>Remark</Text>
            </View>
            {card.card.subjects.map((subject) => (
              <View key={subject.name} style={styles.tr} wrap={false}>
                <Text style={[styles.td, { width: "34%" }]}>{subject.name}</Text>
                <Text style={[styles.td, { width: "11%", textAlign: "right" }]}>{subject.classScore ?? "—"}</Text>
                <Text style={[styles.td, { width: "11%", textAlign: "right" }]}>{subject.examScore ?? "—"}</Text>
                <Text style={[styles.td, { width: "11%", textAlign: "right", fontFamily: "Helvetica-Bold" }]}>
                  {subject.total ?? "—"}
                </Text>
                <Text style={[styles.td, { width: "9%", textAlign: "center" }]}>{subject.grade ?? "—"}</Text>
                <Text style={[styles.td, { width: "10%", textAlign: "center" }]}>{subject.position ?? "—"}</Text>
                <Text style={[styles.td, { width: "14%" }]}>{subject.remark ?? "—"}</Text>
              </View>
            ))}
          </View>

          {/* Summary */}
          <View style={styles.summaryRow}>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Raw total</Text>
              <Text style={styles.summaryValue}>{card.card.row.positionsTotal || "—"}</Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Average</Text>
              <Text style={styles.summaryValue}>
                {card.card.row.average !== null ? `${card.card.row.average.toFixed(1)}%` : "—"}
              </Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Aggregate</Text>
              <Text style={styles.summaryValue}>{card.card.row.aggregate ?? "—"}</Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Position</Text>
              <Text style={styles.summaryValue}>
                {card.card.row.position ?? "—"}
                <Text style={{ fontSize: 6.5, color: COLORS.muted }}>
                  {` / ${card.card.row.cohortSize}`}
                </Text>
              </Text>
            </View>
          </View>

          {/* Remarks */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Remarks</Text>
            <View style={styles.remarkRow}>
              <View style={styles.remarkBox}>
                <Text style={styles.remarkWho}>Class teacher</Text>
                <Text>{card.card.remarks.classTeacher}</Text>
              </View>
              <View style={styles.remarkBox}>
                <Text style={styles.remarkWho}>Head teacher</Text>
                <Text>{card.card.remarks.headTeacher}</Text>
              </View>
            </View>
          </View>

          {/* Promotion + footer */}
          <View style={styles.section}>
            <Text>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Promoted to: </Text>
              {card.card.remarks.promotedTo}
            </Text>
          </View>

          <View style={styles.footer} wrap={false}>
            <View style={styles.signBlock}>
              {school.signature ? <Image style={styles.signImage} src={school.signature} /> : null}
              <Text style={styles.signLine}>{school.headTeacherName ?? "Head Teacher"}</Text>
              <Text style={{ fontSize: 5.8, color: COLORS.muted }}>Head Teacher</Text>
            </View>

            <View style={{ alignItems: "center", width: 70 }}>
              {school.stamp ? <Image style={styles.stampImage} src={school.stamp} /> : null}
              <Text style={{ fontSize: 5.8, color: COLORS.muted }}>School stamp</Text>
            </View>

            <View style={styles.qrBox}>
              {card.qr ? <Image style={styles.qr} src={card.qr} /> : null}
              <Text style={styles.qrText}>
                {card.verifyCode ? `Verify: ${card.verifyCode}` : "Not verified"}
              </Text>
            </View>
          </View>

          <Text style={styles.footnote}>
            {card.verifyCode
              ? `Scan the code or visit /verify and enter ${card.verifyCode} to confirm this report card.`
              : "This card has no verification code yet — request one from the school office."}{" "}
            Computer generated by E-Mock Analysis — valid only with the school stamp and head
            teacher&apos;s signature.
          </Text>
        </Page>
      ))}
    </Document>
  );
}
