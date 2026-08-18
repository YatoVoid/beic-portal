import "server-only";
import { getTableColumns, type Table } from "drizzle-orm";
import { commonAppProfiles, activities, universityApplications, studentDocuments } from "@/db/schema";
import type { FieldWidget, StudentFieldDef } from "@/lib/student-fields-shared";

interface BuildFieldDefsOptions {
  exclude?: string[];
  widgetOverrides?: Record<string, FieldWidget>;
  labelOverrides?: Record<string, string>;
  sectionOverrides?: Record<string, string>;
  monoFields?: Set<string>;
  defaultSection?: string;
}

function prettifyLabel(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
}

function buildFieldDefs(table: Table, options: BuildFieldDefsOptions = {}): StudentFieldDef[] {
  const {
    exclude = [],
    widgetOverrides = {},
    labelOverrides = {},
    sectionOverrides = {},
    monoFields = new Set<string>(),
    defaultSection = "Other",
  } = options;

  const excludeSet = new Set(exclude);
  const columns = getTableColumns(table);
  const defs: StudentFieldDef[] = [];

  for (const [key, col] of Object.entries(columns)) {
    if (col.primary || excludeSet.has(key)) continue;

    const isNumeric = col.dataType === "number" || col.columnType === "PgNumeric";
    const widget: FieldWidget = widgetOverrides[key] ?? (col.enumValues ? "select" : isNumeric ? "number" : "text");

    defs.push({
      key,
      label: labelOverrides[key] ?? prettifyLabel(key),
      section: sectionOverrides[key] ?? defaultSection,
      widget,
      options: col.enumValues ? [...col.enumValues] : undefined,
      mono: monoFields.has(key),
    });
  }

  return defs;
}

const STUDENT_SECTION_OVERRIDES: Record<string, string> = {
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

const STUDENT_WIDGET_OVERRIDES: Record<string, FieldWidget> = {
  dob: "date",
  dateCompleted: "date",
  visaIssued: "date",
  highSchoolEntry: "date",
  graduationDate: "date",
  careerInterest: "textarea",
};

const STUDENT_MONO_FIELDS = new Set(["phone", "visaNumber", "motherPhone", "fatherPhone", "gpa"]);

const STUDENT_LABEL_OVERRIDES: Record<string, string> = {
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

export function getStudentFieldDefs(): StudentFieldDef[] {
  return buildFieldDefs(commonAppProfiles, {
    widgetOverrides: STUDENT_WIDGET_OVERRIDES,
    labelOverrides: STUDENT_LABEL_OVERRIDES,
    sectionOverrides: STUDENT_SECTION_OVERRIDES,
    monoFields: STUDENT_MONO_FIELDS,
  });
}

const ACTIVITY_LABEL_OVERRIDES: Record<string, string> = {
  position: "Title",
  periodLabel: "Period",
  fromDate: "From",
  toDate: "To",
  description: "Summary",
};

const ACTIVITY_WIDGET_OVERRIDES: Record<string, FieldWidget> = {
  description: "textarea",
  fromDate: "month",
  toDate: "month",
};

const ACTIVITY_MONO_FIELDS = new Set(["fromDate", "toDate"]);

export function getActivityFieldDefs(): StudentFieldDef[] {
  return buildFieldDefs(activities, {
    exclude: ["studentId", "sortOrder"],
    labelOverrides: ACTIVITY_LABEL_OVERRIDES,
    widgetOverrides: ACTIVITY_WIDGET_OVERRIDES,
    monoFields: ACTIVITY_MONO_FIELDS,
  });
}

const UNIVERSITY_LABEL_OVERRIDES: Record<string, string> = {
  dueDate: "Due date",
};

const UNIVERSITY_WIDGET_OVERRIDES: Record<string, FieldWidget> = {
  dueDate: "date",
};

export function getUniversityFieldDefs(): StudentFieldDef[] {
  return buildFieldDefs(universityApplications, {
    exclude: ["studentId", "sortOrder"],
    labelOverrides: UNIVERSITY_LABEL_OVERRIDES,
    widgetOverrides: UNIVERSITY_WIDGET_OVERRIDES,
  });
}

export function getDocumentFieldDefs(): StudentFieldDef[] {
  return buildFieldDefs(studentDocuments, {
    exclude: ["studentId", "sortOrder", "status", "fileName", "storagePath", "uploadedAt", "uploadedByUserId"],
    labelOverrides: { name: "Document name" },
  });
}
