import { describe, expect, it } from "vitest";
import { applyExamEdit, buildExam, buildSibling, cleanDate, cleanEmail, cleanSiblingField } from "./common-app-validation";

describe("buildExam", () => {
  it("accepts an SAT score and defaults the label", () => {
    const r = buildExam({ kind: "SAT", score: "1520", date: "2026-05-02" });
    expect(r).toEqual({
      ok: true,
      value: { kind: "SAT", label: "SAT", date: "2026-05-02", score: "1520", detail: null },
    });
  });

  it.each(["399", "1601", "15.5", "abc", ""])("rejects SAT score %j", (score) => {
    expect(buildExam({ kind: "SAT", score }).ok).toBe(false);
  });

  it("builds IELTS detail and keeps overall in sync with the score column", () => {
    const r = buildExam({ kind: "IELTS", score: "7.5", listening: "8", reading: "8.5", writing: "7", speaking: "7.5", date: "2025-09-12", trf: "TRF-1" });
    expect(r.ok && r.value.score).toBe("7.5");
    expect(r.ok && r.value.detail).toEqual({ listening: 8, reading: 8.5, writing: 7, speaking: 7.5, overall: 7.5, date: "2025-09-12", trf: "TRF-1" });
  });

  it("rejects IELTS bands off the half-point grid or missing sections", () => {
    const base = { kind: "IELTS", score: "7", listening: "7", reading: "7", writing: "7", speaking: "7" };
    expect(buildExam({ ...base, score: "7.3" }).ok).toBe(false);
    expect(buildExam({ ...base, score: "9.5" }).ok).toBe(false);
    expect(buildExam({ ...base, speaking: "" }).ok).toBe(false);
  });

  it("enforces TOEFL ranges", () => {
    const base = { kind: "TOEFL", score: "100", reading: "25", listening: "25", speaking: "25", writing: "25" };
    expect(buildExam(base).ok).toBe(true);
    expect(buildExam({ ...base, score: "121" }).ok).toBe(false);
    expect(buildExam({ ...base, reading: "31" }).ok).toBe(false);
  });

  it("requires a name and score for other exams", () => {
    expect(buildExam({ kind: "OTHER", label: "AP Calculus", score: "5" }).ok).toBe(true);
    expect(buildExam({ kind: "OTHER", label: "", score: "5" }).ok).toBe(false);
    expect(buildExam({ kind: "OTHER", label: "AP Calculus", score: "" }).ok).toBe(false);
  });

  it("rejects unknown kinds and bad dates", () => {
    expect(buildExam({ kind: "GRE", score: "1" }).ok).toBe(false);
    expect(buildExam({ kind: "SAT", score: "1200", date: "2026-13-40" }).ok).toBe(false);
  });
});

describe("applyExamEdit", () => {
  const ielts = {
    kind: "IELTS",
    label: "IELTS",
    date: "2025-09-12",
    score: "8.0",
    detail: { listening: 8, reading: 8.5, writing: 7.5, speaking: 8, overall: 8, date: "2025-09-12", trf: "TRF-4471" },
  };

  it("updates a section and preserves the rest", () => {
    const r = applyExamEdit(ielts, "writing", "8");
    expect(r.ok && r.value.detail).toMatchObject({ writing: 8, reading: 8.5, trf: "TRF-4471" });
  });

  it("keeps the detail date in sync when the date changes", () => {
    const r = applyExamEdit(ielts, "date", "2026-01-05");
    expect(r.ok && r.value.date).toBe("2026-01-05");
    expect(r.ok && (r.value.detail as { date: string }).date).toBe("2026-01-05");
  });

  it("rejects invalid values and unknown fields", () => {
    expect(applyExamEdit(ielts, "score", "12").ok).toBe(false);
    expect(applyExamEdit(ielts, "kind", "SAT").ok).toBe(false);
  });
});

describe("siblings", () => {
  it("requires first name and surname", () => {
    expect(buildSibling({ firstName: "Aysel", surname: "Muradli" }).ok).toBe(true);
    expect(buildSibling({ firstName: "", surname: "Muradli" }).ok).toBe(false);
    expect(cleanSiblingField("surname", "   ").ok).toBe(false);
  });

  it("rejects unknown fields and overlong text", () => {
    expect(cleanSiblingField("id", "x").ok).toBe(false);
    expect(cleanSiblingField("school", "x".repeat(201)).ok).toBe(false);
  });
});

describe("cleanEmail and cleanDate", () => {
  it("allows empty, rejects malformed", () => {
    expect(cleanEmail("").ok).toBe(true);
    expect(cleanEmail("a@b.co").ok).toBe(true);
    expect(cleanEmail("not-an-email").ok).toBe(false);
    expect(cleanDate("").ok).toBe(true);
    expect(cleanDate("2026-02-28").ok).toBe(true);
    expect(cleanDate("2026-02-30").ok).toBe(false);
    expect(cleanDate("02/03/2026").ok).toBe(false);
  });
});
