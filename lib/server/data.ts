import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  students as studentsTable,
  commonAppProfiles,
  siblings as siblingsTable,
  examRecords,
  schoolRecords,
  activities as activitiesTable,
  universityApplications,
  studentDocuments,
} from "@/db/schema";
import type { Student, ExamRow } from "@/lib/types";

function toCommonApp(
  profile: typeof commonAppProfiles.$inferSelect,
  siblingRows: (typeof siblingsTable.$inferSelect)[],
  examRows: (typeof examRecords.$inferSelect)[],
  schoolRows: (typeof schoolRecords.$inferSelect)[]
): Student["commonApp"] {
  const sat: ExamRow[] = examRows
    .filter((e) => e.kind === "SAT")
    .map((e) => ({ subject: e.label, date: e.date, score: e.score }));
  const otherExams: ExamRow[] = examRows
    .filter((e) => e.kind === "OTHER")
    .map((e) => ({ subject: e.label, date: e.date, score: e.score }));
  const ieltsRow = examRows.find((e) => e.kind === "IELTS");
  const toeflRow = examRows.find((e) => e.kind === "TOEFL");

  return {
    dateCompleted: profile.dateCompleted,
    dob: profile.dob,
    homeAddress: profile.homeAddress,
    phone: profile.phone,
    languages: profile.languages,
    visaNumber: profile.visaNumber,
    visaIssued: profile.visaIssued,
    parentsMaritalStatus: profile.parentsMaritalStatus,
    mother: {
      firstName: profile.motherFirstName,
      surname: profile.motherSurname,
      email: profile.motherEmail,
      phone: profile.motherPhone,
      occupation: profile.motherOccupation,
      educationLevel: profile.motherEducationLevel,
      institution: profile.motherInstitution,
    },
    father: {
      firstName: profile.fatherFirstName,
      surname: profile.fatherSurname,
      email: profile.fatherEmail,
      phone: profile.fatherPhone,
      occupation: profile.fatherOccupation,
      educationLevel: profile.fatherEducationLevel,
      institution: profile.fatherInstitution,
    },
    siblings: siblingRows.map((s) => ({
      id: s.id,
      firstName: s.firstName,
      surname: s.surname,
      dob: s.dob,
      gradeOrYear: s.gradeOrYear,
      school: s.school,
    })),
    highSchoolEntry: profile.highSchoolEntry,
    graduationDate: profile.graduationDate,
    highSchoolName: profile.highSchoolName,
    graduatingClassSize: profile.graduatingClassSize,
    gpa: Number(profile.gpa),
    gpaType: profile.gpaType,
    careerInterest: profile.careerInterest,
    schools: schoolRows.map((r) => ({
      id: r.id,
      schoolName: r.schoolName,
      cityCountry: r.cityCountry,
      curriculum: r.curriculum,
      fromDate: r.fromDate,
      toDate: r.toDate,
      subjects: r.subjects,
    })),
    sat,
    ielts: ieltsRow ? (ieltsRow.detail as Student["commonApp"]["ielts"]) : null,
    toefl: toeflRow ? (toeflRow.detail as Student["commonApp"]["toefl"]) : null,
    otherExams,
    exams: examRows.map((e) => ({
      id: e.id,
      kind: e.kind,
      label: e.label,
      date: e.date,
      score: e.score,
      detail: (e.detail as Record<string, string | number> | null) ?? null,
    })),
  };
}

async function assembleStudent(row: typeof studentsTable.$inferSelect): Promise<Student> {
  const [profile, siblingRows, examRows, schoolRows, activityRows, universityRows, documentRows] = await Promise.all([
    db.select().from(commonAppProfiles).where(eq(commonAppProfiles.studentId, row.id)).then((r) => r[0]),
    db.select().from(siblingsTable).where(eq(siblingsTable.studentId, row.id)).orderBy(siblingsTable.sortOrder),
    db.select().from(examRecords).where(eq(examRecords.studentId, row.id)).orderBy(examRecords.sortOrder),
    db.select().from(schoolRecords).where(eq(schoolRecords.studentId, row.id)).orderBy(schoolRecords.sortOrder),
    db.select().from(activitiesTable).where(eq(activitiesTable.studentId, row.id)).orderBy(activitiesTable.sortOrder),
    db
      .select()
      .from(universityApplications)
      .where(eq(universityApplications.studentId, row.id))
      .orderBy(universityApplications.sortOrder),
    db.select().from(studentDocuments).where(eq(studentDocuments.studentId, row.id)).orderBy(studentDocuments.sortOrder),
  ]);

  return {
    id: row.id,
    fullName: row.fullName,
    grade: row.grade,
    photoInitials: row.photoInitials,
    avatarUrl: row.avatarUpdatedAt ? `/api/avatars/student/${row.id}?v=${row.avatarUpdatedAt.getTime()}` : null,
    commonApp: toCommonApp(profile, siblingRows, examRows, schoolRows),
    activities: activityRows.map((a) => ({
      id: a.id,
      type: a.type,
      position: a.position,
      organization: a.organization,
      periodLabel: a.periodLabel,
      from: a.fromDate,
      to: a.toDate,
      description: a.description,
    })),
    universities: universityRows.map((u) => ({
      id: u.id,
      name: u.name,
      cycle: u.cycle,
      status: u.status,
      dueDate: u.dueDate,
    })),
    documents: documentRows.map((d) => ({
      id: d.id,
      name: d.name,
      status: d.status,
      uploadedAt: d.uploadedAt?.toISOString().slice(0, 10),
      fileName: d.fileName ?? undefined,
    })),
  };
}

export async function listStudents(): Promise<Student[]> {
  const rows = await db.select().from(studentsTable).orderBy(studentsTable.fullName);
  return Promise.all(rows.map(assembleStudent));
}

export async function getStudent(id: string): Promise<Student | undefined> {
  const rows = await db.select().from(studentsTable).where(eq(studentsTable.id, id)).limit(1);
  if (!rows[0]) return undefined;
  return assembleStudent(rows[0]);
}

export async function getStudentIdForUser(userId: string): Promise<string | undefined> {
  const rows = await db.select({ id: studentsTable.id }).from(studentsTable).where(eq(studentsTable.userId, userId)).limit(1);
  return rows[0]?.id;
}
