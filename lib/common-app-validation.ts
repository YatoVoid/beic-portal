export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const fail = <T = never>(error: string): Result<T> => ({ ok: false, error });

export const MAX_TEXT = 200;
export const EXAM_KINDS = ["SAT", "IELTS", "TOEFL", "OTHER"] as const;
export type ExamKind = (typeof EXAM_KINDS)[number];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cleanText(value: string, max = MAX_TEXT): Result<string> {
  const trimmed = value.trim();
  if (trimmed.length > max) return fail(`Must be ${max} characters or fewer`);
  return ok(trimmed);
}

export function cleanRequiredText(value: string, max = MAX_TEXT): Result<string> {
  const result = cleanText(value, max);
  if (result.ok && result.value === "") return fail("Required");
  return result;
}

export function cleanDate(value: string): Result<string> {
  const trimmed = value.trim();
  if (trimmed === "") return ok("");
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (!DATE_RE.test(trimmed) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    return fail("Enter a valid date");
  }
  return ok(trimmed);
}

export function cleanEmail(value: string): Result<string> {
  const text = cleanText(value);
  if (!text.ok || text.value === "") return text;
  return EMAIL_RE.test(text.value) ? text : fail("Enter a valid email address");
}

function parseNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

function parseBand(value: string, label: string): Result<number> {
  const n = parseNumber(value);
  if (n === null || n < 0 || n > 9 || (n * 2) % 1 !== 0) return fail(`${label} must be a band from 0 to 9 in steps of 0.5`);
  return ok(n);
}

function parseWhole(value: string, label: string, min: number, max: number): Result<number> {
  const n = parseNumber(value);
  if (n === null || !Number.isInteger(n) || n < min || n > max) return fail(`${label} must be a whole number from ${min} to ${max}`);
  return ok(n);
}

export interface ExamInput {
  kind: string;
  label?: string;
  date?: string;
  score?: string;
  listening?: string;
  reading?: string;
  writing?: string;
  speaking?: string;
  trf?: string;
}

export interface ExamValues {
  kind: ExamKind;
  label: string;
  date: string;
  score: string;
  detail: Record<string, string | number> | null;
}

export function buildExam(input: ExamInput): Result<ExamValues> {
  const kind = EXAM_KINDS.find((k) => k === input.kind);
  if (!kind) return fail("Unknown exam type");

  const date = cleanDate(input.date ?? "");
  if (!date.ok) return date;

  if (kind === "SAT") {
    const score = parseWhole(input.score ?? "", "SAT score", 400, 1600);
    if (!score.ok) return score;
    const label = cleanText(input.label ?? "");
    if (!label.ok) return label;
    return ok({ kind, label: label.value || "SAT", date: date.value, score: String(score.value), detail: null });
  }

  if (kind === "OTHER") {
    const label = cleanRequiredText(input.label ?? "");
    if (!label.ok) return fail("Exam name is required");
    const score = cleanRequiredText(input.score ?? "", 20);
    if (!score.ok) return fail(score.error === "Required" ? "Score is required" : score.error);
    return ok({ kind, label: label.value, date: date.value, score: score.value, detail: null });
  }

  if (kind === "IELTS") {
    const overall = parseBand(input.score ?? "", "Overall");
    if (!overall.ok) return overall;
    const bands: Record<string, number> = {};
    for (const key of ["listening", "reading", "writing", "speaking"] as const) {
      const band = parseBand(input[key] ?? "", key[0].toUpperCase() + key.slice(1));
      if (!band.ok) return band;
      bands[key] = band.value;
    }
    const trf = cleanText(input.trf ?? "", 40);
    if (!trf.ok) return trf;
    return ok({
      kind,
      label: "IELTS",
      date: date.value,
      score: overall.value.toFixed(1),
      detail: { ...bands, overall: overall.value, date: date.value, trf: trf.value },
    });
  }

  const total = parseWhole(input.score ?? "", "Total", 0, 120);
  if (!total.ok) return total;
  const sections: Record<string, number> = {};
  for (const key of ["reading", "listening", "speaking", "writing"] as const) {
    const section = parseWhole(input[key] ?? "", key[0].toUpperCase() + key.slice(1), 0, 30);
    if (!section.ok) return section;
    sections[key] = section.value;
  }
  return ok({
    kind,
    label: "TOEFL",
    date: date.value,
    score: String(total.value),
    detail: { ...sections, total: total.value, date: date.value },
  });
}

export const EXAM_EDITABLE_FIELDS = new Set(["label", "date", "score", "listening", "reading", "writing", "speaking", "trf"]);

interface ExamRow {
  kind: string;
  label: string;
  date: string;
  score: string;
  detail: unknown;
}

export function applyExamEdit(row: ExamRow, field: string, value: string): Result<ExamValues> {
  if (!EXAM_EDITABLE_FIELDS.has(field)) return fail("Field is not editable");
  const detail = (row.detail && typeof row.detail === "object" ? row.detail : {}) as Record<string, unknown>;
  const input: ExamInput = {
    kind: row.kind,
    label: row.label,
    date: row.date,
    score: row.score,
    trf: typeof detail.trf === "string" ? detail.trf : "",
  };
  for (const key of ["listening", "reading", "writing", "speaking"] as const) {
    if (detail[key] !== undefined) input[key] = String(detail[key]);
  }
  input[field as keyof ExamInput] = value;
  return buildExam(input);
}

export const SIBLING_FIELDS = ["firstName", "surname", "dob", "gradeOrYear", "school"] as const;
export type SiblingField = (typeof SIBLING_FIELDS)[number];
export type SiblingValues = Record<SiblingField, string>;

export function cleanSiblingField(field: string, value: string): Result<string> {
  switch (field) {
    case "firstName":
    case "surname":
      return cleanRequiredText(value, 80);
    case "dob":
      return cleanDate(value);
    case "gradeOrYear":
      return cleanText(value, 40);
    case "school":
      return cleanText(value);
    default:
      return fail("Field is not editable");
  }
}

const SIBLING_LABELS: Record<SiblingField, string> = {
  firstName: "First name",
  surname: "Surname",
  dob: "Date of birth",
  gradeOrYear: "Grade / year",
  school: "School",
};

export function buildSibling(input: Partial<Record<string, string>>): Result<SiblingValues> {
  const values = {} as SiblingValues;
  for (const field of SIBLING_FIELDS) {
    const cleaned = cleanSiblingField(field, input[field] ?? "");
    if (!cleaned.ok) return fail(`${SIBLING_LABELS[field]}: ${cleaned.error}`);
    values[field] = cleaned.value;
  }
  return ok(values);
}

export const CURRICULA = ["IGCSE", "A Level", "IB", "AP", "National", "Other"] as const;
export const MAX_SUBJECTS = 20;

export interface SchoolValues {
  schoolName: string;
  cityCountry: string;
  curriculum: string;
  fromDate: string;
  toDate: string;
  subjects: string[];
}

export const SCHOOL_EDITABLE_FIELDS = ["schoolName", "cityCountry", "curriculum", "fromDate", "toDate", "subjects"] as const;

function cleanRequiredDate(value: string, label: string, allowPresent: boolean): Result<string> {
  if (allowPresent && value.trim().toLowerCase() === "present") return ok("present");
  const date = cleanDate(value);
  if (!date.ok || date.value === "") return fail(`${label}: enter a date`);
  return date;
}

export function parseSubjects(value: string): Result<string[]> {
  const seen = new Set<string>();
  const subjects: string[] = [];
  for (const part of value.split(/[,\n]/)) {
    const name = part.trim().replace(/\s+/g, " ");
    if (name === "") continue;
    if (name.length > 60) return fail("Each subject must be 60 characters or fewer");
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    subjects.push(name);
  }
  if (subjects.length > MAX_SUBJECTS) return fail(`List at most ${MAX_SUBJECTS} subjects`);
  return ok(subjects);
}

export function buildSchool(input: Partial<Record<string, string>>): Result<SchoolValues> {
  const schoolName = cleanRequiredText(input.schoolName ?? "");
  if (!schoolName.ok) return fail(`School name: ${schoolName.error}`);
  const cityCountry = cleanText(input.cityCountry ?? "", 100);
  if (!cityCountry.ok) return fail(`City / country: ${cityCountry.error}`);
  const curriculum = cleanText(input.curriculum ?? "", 40);
  if (!curriculum.ok) return fail(`Curriculum: ${curriculum.error}`);
  const fromDate = cleanRequiredDate(input.fromDate ?? "", "From", false);
  if (!fromDate.ok) return fromDate;
  const toDate = cleanRequiredDate(input.toDate ?? "", "To", true);
  if (!toDate.ok) return toDate;
  if (toDate.value !== "present" && toDate.value < fromDate.value) return fail("To must be on or after From");
  const subjects = parseSubjects(input.subjects ?? "");
  if (!subjects.ok) return subjects;

  return ok({
    schoolName: schoolName.value,
    cityCountry: cityCountry.value,
    curriculum: curriculum.value,
    fromDate: fromDate.value,
    toDate: toDate.value,
    subjects: subjects.value,
  });
}

export function applySchoolEdit(row: SchoolValues, field: string, value: string): Result<SchoolValues> {
  if (!(SCHOOL_EDITABLE_FIELDS as readonly string[]).includes(field)) return fail("Field is not editable");
  const input: Record<string, string> = { ...row, subjects: row.subjects.join(", ") };
  input[field] = value;
  return buildSchool(input);
}
