import { describe, it, expect } from "vitest";
import { getDemoDataset } from "@/lib/demo/dataset";
import { buildCards } from "@/lib/report-cards/build-cards";

describe("buildCards", () => {
  const dataset = getDemoDataset();
  const cls = dataset.classes[0];
  const assessment = dataset.assessments[0];

  it("returns one card per active student in the class", () => {
    const cards = buildCards(dataset, cls.id, assessment.id);
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.length).toBeLessThanOrEqual(dataset.students.filter((s) => s.classId === cls.id).length);
  });

  it("carries subject marks, a grade and generated remarks", () => {
    const [card] = buildCards(dataset, cls.id, assessment.id);
    expect(card.subjects.length).toBe(dataset.subjects.length);
    expect(card.remarks.classTeacher.length).toBeGreaterThan(0);
    expect(card.remarks.headTeacher.length).toBeGreaterThan(0);
    expect(card.remarks.promotedTo.length).toBeGreaterThan(0);
    for (const subject of card.subjects) {
      if (subject.total === null) continue;
      expect(subject.total).toBeGreaterThanOrEqual(0);
      expect(subject.total).toBeLessThanOrEqual(100);
      expect(subject.grade === null || subject.grade >= 1).toBe(true);
    }
  });

  it("returns an empty list for unknown ids", () => {
    expect(buildCards(dataset, "no-such-class", assessment.id)).toEqual([]);
    expect(buildCards(dataset, cls.id, "no-such-assessment")).toEqual([]);
  });
});
