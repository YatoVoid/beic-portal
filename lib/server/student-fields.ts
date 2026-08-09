import "server-only";
import { getTableColumns } from "drizzle-orm";
import { commonAppProfiles } from "@/db/schema";
import type { FieldWidget, StudentFieldDef } from "@/lib/student-fields-shared";

const SECTION_OVERRIDES: Record<string, string> = {
  dateCompleted: "Personal",
  dob: "Personal",
  homeAddress: "Personal",
  phone: "Personal",
  languages: "Personal",
  visaNumber: "Personal",
  visaIssued: "Personal",
  parentsMaritalStatus: "Family",
  motherFirstName: "Family",
  motherSurname: "Family",
  motherEmail: "Family",
  motherPhone: "Family",
  motherOccupation: "Family",
  motherEducationLevel: "Family",
  motherInstitution: "Family",
  fatherFirstName: "Family",
  fatherSurname: "Family",
  fatherEmail: "Family",
  fatherPhone: "Family",
  fatherOccupation: "Family",
  fatherEducationLevel: "Family",
  fatherInstitution: "Family",
  highSchoolEntry: "Academic",
  graduationDate: "Academic",
  highSchoolName: "Academic",
  graduatingClassSize: "Academic",
  gpa: "Academic",
  gpaType: "Academic",
  careerInterest: "Academic",
};

const WIDGET_OVERRIDES: Record<string, FieldWidget> = {
  dob: "date",
  dateCompleted: "date",
  visaIssued: "date",
  highSchoolEntry: "date",
  graduationDate: "date",
  careerInterest: "textarea",
};

const MONO_FIELDS = new Set(["phone", "visaNumber", "motherPhone", "fatherPhone", "gpa"]);

const LABEL_OVERRIDES: Record<string, string> = {
  dob: "Date of birth",
  gpa: "Cumulative GPA",
  gpaType: "GPA type",
  homeAddress: "Home address",
  visaNumber: "U.S. visa number",
  visaIssued: "U.S. visa issued",
  dateCompleted: "Date completed",
  highSchoolEntry: "High school entry",
  graduationDate: "Graduation date",
  highSchoolName: "High school",
  graduatingClassSize: "Graduating class size",
  careerInterest: "Career interest",
  parentsMaritalStatus: "Parents' marital status",
};

function prettifyLabel(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
}

export function getStudentFieldDefs(): StudentFieldDef[] {
  const columns = getTableColumns(commonAppProfiles);
  const defs: StudentFieldDef[] = [];

  for (const [key, col] of Object.entries(columns)) {
    if (col.primary) continue;

    const isNumeric = col.dataType === "number" || col.columnType === "PgNumeric";
    const widget: FieldWidget = WIDGET_OVERRIDES[key] ?? (col.enumValues ? "select" : isNumeric ? "number" : "text");

    defs.push({
      key,
      label: LABEL_OVERRIDES[key] ?? prettifyLabel(key),
      section: SECTION_OVERRIDES[key] ?? "Other",
      widget,
      options: col.enumValues ? [...col.enumValues] : undefined,
      mono: MONO_FIELDS.has(key),
    });
  }

  return defs;
}
