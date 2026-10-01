"use server";

import { and, eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { mkdir, writeFile, unlink, rm } from "fs/promises";
import path from "path";
import { db } from "@/db";
import {
  students,
  commonAppProfiles,
  universityApplications,
  studentDocuments,
  activities,
  users,
  siblings,
  examRecords,
  schoolRecords,
} from "@/db/schema";
import { createSession, destroySession, getCurrentUser, hashPassword, verifyPassword } from "./auth";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from "./login-throttle";
import { getStudentFieldDefs, getActivityFieldDefs, getUniversityFieldDefs, getDocumentFieldDefs } from "./student-fields";
import { cleanUploadName } from "@/lib/upload-name";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL, STANDARD_DOCUMENT_NAMES } from "@/lib/constants";
import type { ApplicationCycle, ApplicationStatus } from "@/lib/types";
import {
  applyExamEdit,
  applySchoolEdit,
  buildExam,
  buildSchool,
  buildSibling,
  cleanEmail,
  cleanSiblingField,
  cleanText,
  type ExamInput,
} from "@/lib/common-app-validation";

export type FieldResult = { error: string | null };

const STORAGE_ROOT = path.join(process.cwd(), "storage", "documents");
const AVATAR_STORAGE_ROOT = path.join(process.cwd(), "storage", "avatars");
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in");
  return user;
}

async function requireTeacher() {
  const user = await requireUser();
  if (user.role !== "teacher") throw new Error("Only a teacher can edit family, school, and exam information");
  return user;
}

async function assertStudentAccess(studentId: string, userId: string, role: string) {
  if (role === "teacher") return;
  const rows = await db.select({ userId: students.userId }).from(students).where(eq(students.id, studentId)).limit(1);
  if (rows[0]?.userId !== userId) throw new Error("Not authorized for this student");
}

export type LoginState = { error: string | null };

const DUMMY_PASSWORD_HASH = "$2b$10$Zj0q7S97B0RUfj015WKG9uujJQxH2I2sypy6JtOU55VRuIIyXCW9G";

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const ip = (await headers()).get("x-real-ip") ?? "unknown";

  if (isLoginBlocked(email, ip)) {
    console.warn(`login blocked: too many failures email=${email} ip=${ip}`);
    return { error: "Too many failed attempts. Try again in 15 minutes." };
  }

  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  // Compare against a dummy hash when the account doesn't exist so response time doesn't reveal which emails are registered.
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !ok) {
    recordLoginFailure(email, ip);
    console.warn(`login failed email=${email} ip=${ip}`);
    return { error: "Incorrect email or password." };
  }

  clearLoginFailures(email);
  await createSession(user.id);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

const STUDENT_EDITABLE_FIELDS = new Set(["homeAddress", "phone", "languages", "visaNumber"]);
const TEACHER_ONLY_FIELDS = new Set([
  "dob",
  "highSchoolName",
  "graduationDate",
  "graduatingClassSize",
  "gpa",
  "gpaType",
  "careerInterest",
  "parentsMaritalStatus",
  ...["mother", "father"].flatMap((p) =>
    ["FirstName", "Surname", "Email", "Phone", "Occupation", "EducationLevel", "Institution"].map((f) => `${p}${f}`)
  ),
]);

const FIELD_COLUMNS: Record<string, keyof typeof commonAppProfiles.$inferInsert> = {
  dob: "dob",
  homeAddress: "homeAddress",
  phone: "phone",
  languages: "languages",
  visaNumber: "visaNumber",
  highSchoolName: "highSchoolName",
  graduationDate: "graduationDate",
  graduatingClassSize: "graduatingClassSize",
  gpa: "gpa",
  gpaType: "gpaType",
  careerInterest: "careerInterest",
  parentsMaritalStatus: "parentsMaritalStatus",
  ...Object.fromEntries(
    ["mother", "father"].flatMap((p) =>
      ["FirstName", "Surname", "Email", "Phone", "Occupation", "EducationLevel", "Institution"].map((f) => [`${p}${f}`, `${p}${f}`])
    )
  ),
} as Record<string, keyof typeof commonAppProfiles.$inferInsert>;

export async function updateCommonAppField(studentId: string, field: string, value: string): Promise<FieldResult> {
  const user = await requireUser();

  const allowed = user.role === "teacher" ? new Set([...STUDENT_EDITABLE_FIELDS, ...TEACHER_ONLY_FIELDS]) : STUDENT_EDITABLE_FIELDS;
  if (!allowed.has(field)) throw new Error("Field is not editable for this role");
  await assertStudentAccess(studentId, user.id, user.role);

  const column = FIELD_COLUMNS[field];
  if (!column) throw new Error("Unknown field");

  const cleaned = field.endsWith("Email") ? cleanEmail(value) : cleanText(value);
  if (!cleaned.ok) return { error: cleaned.error };

  let stored: string | number = cleaned.value;
  if (field === "graduatingClassSize") stored = Number(value) || 0;
  if (field === "gpa") stored = String(Number(value) || 0);
  if (field === "gpaType") stored = value === "weighted" ? "weighted" : "unweighted";

  await db
    .update(commonAppProfiles)
    .set({ [column]: stored })
    .where(eq(commonAppProfiles.studentId, studentId));

  revalidatePath(`/admin/students/${studentId}`);
  return { error: null };
}

export async function updateUniversityApplication(
  studentId: string,
  universityId: string,
  patch: { cycle?: ApplicationCycle; status?: ApplicationStatus }
) {
  const user = await requireUser();
  if (user.role !== "teacher") throw new Error("Only a teacher can edit university applications");

  await db.update(universityApplications).set(patch).where(eq(universityApplications.id, universityId));
  revalidatePath(`/admin/students/${studentId}`);
}

export async function addUniversityApplication(studentId: string, formData: FormData) {
  const user = await requireUser();
  if (user.role !== "teacher") throw new Error("Only a teacher can add a university application");

  const values: Record<string, string> = {};
  for (const field of getUniversityFieldDefs()) {
    values[field.key] = String(formData.get(field.key) ?? "");
  }

  const [existingMax] = await db
    .select({ max: universityApplications.sortOrder })
    .from(universityApplications)
    .where(eq(universityApplications.studentId, studentId))
    .orderBy(desc(universityApplications.sortOrder))
    .limit(1);

  await db.insert(universityApplications).values({
    studentId,
    sortOrder: (existingMax?.max ?? -1) + 1,
    ...values,
  } as typeof universityApplications.$inferInsert);

  revalidatePath(`/admin/students/${studentId}`);
}

export async function deleteUniversityApplication(studentId: string, universityId: string) {
  const user = await requireUser();
  if (user.role !== "teacher") throw new Error("Only a teacher can remove a university application");

  await db.delete(universityApplications).where(eq(universityApplications.id, universityId));
  revalidatePath(`/admin/students/${studentId}`);
}

export async function uploadStudentDocument(formData: FormData) {
  const user = await requireUser();
  const studentId = String(formData.get("studentId") ?? "");
  const documentId = String(formData.get("documentId") ?? "");
  const file = formData.get("file") as File | null;
  if (!file || !studentId || !documentId) throw new Error("Missing upload data");
  if (!UUID_RE.test(studentId) || !UUID_RE.test(documentId)) throw new Error("Document not found");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error(`File is larger than ${MAX_UPLOAD_LABEL}`);

  await assertStudentAccess(studentId, user.id, user.role);

  const [doc] = await db
    .select({ storagePath: studentDocuments.storagePath })
    .from(studentDocuments)
    .where(and(eq(studentDocuments.id, documentId), eq(studentDocuments.studentId, studentId)))
    .limit(1);
  if (!doc) throw new Error("Document not found");

  const fileName = cleanUploadName(file.name);
  const dir = path.join(STORAGE_ROOT, studentId);
  await mkdir(dir, { recursive: true });
  const storagePath = path.join(dir, `${documentId}-${fileName}`);
  await writeFile(storagePath, Buffer.from(await file.arrayBuffer()));
  if (doc.storagePath && doc.storagePath !== storagePath) {
    await unlink(doc.storagePath).catch(() => {});
  }

  await db
    .update(studentDocuments)
    .set({
      status: "uploaded",
      fileName,
      storagePath,
      uploadedAt: new Date(),
      uploadedByUserId: user.id,
    })
    .where(and(eq(studentDocuments.id, documentId), eq(studentDocuments.studentId, studentId)));

  revalidatePath(`/admin/students/${studentId}`);
}

export async function uploadStudentAvatar(studentId: string, formData: FormData) {
  const user = await requireUser();
  const file = formData.get("file") as File | null;
  if (!file) throw new Error("Missing image data");
  if (file.size > MAX_AVATAR_BYTES) throw new Error("Image is too large");

  await assertStudentAccess(studentId, user.id, user.role);

  const dir = path.join(AVATAR_STORAGE_ROOT, "students");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${studentId}.png`), Buffer.from(await file.arrayBuffer()));

  await db.update(students).set({ avatarUpdatedAt: new Date() }).where(eq(students.id, studentId));

  revalidatePath("/admin", "layout");
}

export async function uploadUserAvatar(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "teacher") throw new Error("Only a teacher can set their own avatar this way");
  const file = formData.get("file") as File | null;
  if (!file) throw new Error("Missing image data");
  if (file.size > MAX_AVATAR_BYTES) throw new Error("Image is too large");

  const dir = path.join(AVATAR_STORAGE_ROOT, "users");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${user.id}.png`), Buffer.from(await file.arrayBuffer()));

  await db.update(users).set({ avatarUpdatedAt: new Date() }).where(eq(users.id, user.id));

  revalidatePath("/admin", "layout");
}

export async function deleteStudentDocument(studentId: string, documentId: string) {
  const user = await requireUser();
  if (user.role !== "teacher") throw new Error("Only a teacher can delete documents");

  const rows = await db.select().from(studentDocuments).where(eq(studentDocuments.id, documentId)).limit(1);
  const doc = rows[0];
  if (doc?.storagePath) {
    await unlink(doc.storagePath).catch(() => {});
  }

  await db
    .update(studentDocuments)
    .set({ status: "missing", fileName: null, storagePath: null, uploadedAt: null, uploadedByUserId: null })
    .where(eq(studentDocuments.id, documentId));

  revalidatePath(`/admin/students/${studentId}`);
}

export async function deleteStudent(studentId: string): Promise<FieldResult> {
  const user = await requireUser();
  if (user.role !== "teacher") throw new Error("Only a teacher can delete a student");
  if (!UUID_RE.test(studentId)) return { error: "Student not found." };

  const deleted = await db.transaction(async (tx) => {
    const [student] = await tx
      .select({ fullName: students.fullName, userId: students.userId })
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);
    if (!student) return null;

    await tx.delete(students).where(eq(students.id, studentId));
    if (student.userId) {
      await tx.delete(users).where(and(eq(users.id, student.userId), eq(users.role, "student")));
    }
    return student;
  });
  if (!deleted) return { error: "Student not found." };

  // Files go after the commit so a failed transaction never leaves rows pointing at deleted files.
  await rm(path.join(STORAGE_ROOT, studentId), { recursive: true, force: true }).catch(() => {});
  await rm(path.join(AVATAR_STORAGE_ROOT, "students", `${studentId}.png`), { force: true }).catch(() => {});

  console.info(`student deleted id=${studentId} name=${JSON.stringify(deleted.fullName)} by=${user.id}`);
  revalidatePath("/admin");
  redirect("/admin");
}

export async function addDocumentRequirement(studentId: string, formData: FormData) {
  const user = await requireUser();
  if (user.role !== "teacher") throw new Error("Only a teacher can add a required document");

  const values: Record<string, string> = {};
  for (const field of getDocumentFieldDefs()) {
    values[field.key] = String(formData.get(field.key) ?? "");
  }

  const [existingMax] = await db
    .select({ max: studentDocuments.sortOrder })
    .from(studentDocuments)
    .where(eq(studentDocuments.studentId, studentId))
    .orderBy(desc(studentDocuments.sortOrder))
    .limit(1);

  await db.insert(studentDocuments).values({
    studentId,
    status: "missing",
    sortOrder: (existingMax?.max ?? -1) + 1,
    ...values,
  } as typeof studentDocuments.$inferInsert);

  revalidatePath(`/admin/students/${studentId}`);
}

export async function removeDocumentRequirement(studentId: string, documentId: string) {
  const user = await requireUser();
  if (user.role !== "teacher") throw new Error("Only a teacher can remove a required document");

  const rows = await db.select().from(studentDocuments).where(eq(studentDocuments.id, documentId)).limit(1);
  const doc = rows[0];
  if (doc?.storagePath) {
    await unlink(doc.storagePath).catch(() => {});
  }

  await db.delete(studentDocuments).where(eq(studentDocuments.id, documentId));
  revalidatePath(`/admin/students/${studentId}`);
}

const ACTIVITY_FIELD_COLUMNS: Record<string, keyof typeof activities.$inferInsert> = {
  type: "type",
  position: "position",
  organization: "organization",
  periodLabel: "periodLabel",
  from: "fromDate",
  to: "toDate",
  description: "description",
};

export async function updateActivityField(studentId: string, activityId: string, field: string, value: string) {
  const user = await requireUser();
  await assertStudentAccess(studentId, user.id, user.role);

  const column = ACTIVITY_FIELD_COLUMNS[field];
  if (!column) throw new Error("Unknown field");

  await db
    .update(activities)
    .set({ [column]: value })
    .where(and(eq(activities.id, activityId), eq(activities.studentId, studentId)));

  revalidatePath(`/admin/students/${studentId}`);
}

export async function addActivity(studentId: string, formData: FormData) {
  const user = await requireUser();
  await assertStudentAccess(studentId, user.id, user.role);

  const values: Record<string, string> = {};
  for (const field of getActivityFieldDefs()) {
    values[field.key] = String(formData.get(field.key) ?? "");
  }

  const [existingMax] = await db
    .select({ max: activities.sortOrder })
    .from(activities)
    .where(eq(activities.studentId, studentId))
    .orderBy(desc(activities.sortOrder))
    .limit(1);

  await db.insert(activities).values({
    studentId,
    sortOrder: (existingMax?.max ?? -1) + 1,
    ...values,
  } as typeof activities.$inferInsert);

  revalidatePath(`/admin/students/${studentId}`);
}

export async function deleteActivity(studentId: string, activityId: string) {
  const user = await requireUser();
  await assertStudentAccess(studentId, user.id, user.role);

  await db.delete(activities).where(and(eq(activities.id, activityId), eq(activities.studentId, studentId)));
  revalidatePath(`/admin/students/${studentId}`);
}

export async function addSibling(studentId: string, formData: FormData): Promise<FieldResult> {
  await requireTeacher();

  const built = buildSibling(Object.fromEntries(Array.from(formData.entries()).map(([k, v]) => [k, String(v)])));
  if (!built.ok) return { error: built.error };

  const [existingMax] = await db
    .select({ max: siblings.sortOrder })
    .from(siblings)
    .where(eq(siblings.studentId, studentId))
    .orderBy(desc(siblings.sortOrder))
    .limit(1);

  await db.insert(siblings).values({ studentId, sortOrder: (existingMax?.max ?? -1) + 1, ...built.value });

  revalidatePath(`/admin/students/${studentId}`);
  return { error: null };
}

export async function updateSiblingField(
  studentId: string,
  siblingId: string,
  field: string,
  value: string
): Promise<FieldResult> {
  await requireTeacher();

  const cleaned = cleanSiblingField(field, value);
  if (!cleaned.ok) return { error: cleaned.error };

  await db
    .update(siblings)
    .set({ [field]: cleaned.value })
    .where(and(eq(siblings.id, siblingId), eq(siblings.studentId, studentId)));

  revalidatePath(`/admin/students/${studentId}`);
  return { error: null };
}

export async function deleteSibling(studentId: string, siblingId: string) {
  await requireTeacher();

  await db.delete(siblings).where(and(eq(siblings.id, siblingId), eq(siblings.studentId, studentId)));
  revalidatePath(`/admin/students/${studentId}`);
}

export async function addSchool(studentId: string, formData: FormData): Promise<FieldResult> {
  await requireTeacher();

  const built = buildSchool(Object.fromEntries(Array.from(formData.entries()).map(([k, v]) => [k, String(v)])));
  if (!built.ok) return { error: built.error };

  const [existingMax] = await db
    .select({ max: schoolRecords.sortOrder })
    .from(schoolRecords)
    .where(eq(schoolRecords.studentId, studentId))
    .orderBy(desc(schoolRecords.sortOrder))
    .limit(1);

  await db.insert(schoolRecords).values({ studentId, sortOrder: (existingMax?.max ?? -1) + 1, ...built.value });

  revalidatePath(`/admin/students/${studentId}`);
  return { error: null };
}

export async function updateSchoolField(
  studentId: string,
  schoolId: string,
  field: string,
  value: string
): Promise<FieldResult> {
  await requireTeacher();

  const scope = and(eq(schoolRecords.id, schoolId), eq(schoolRecords.studentId, studentId));
  const [row] = await db.select().from(schoolRecords).where(scope).limit(1);
  if (!row) return { error: "School record not found" };

  const built = applySchoolEdit(row, field, value);
  if (!built.ok) return { error: built.error };

  await db.update(schoolRecords).set(built.value).where(scope);

  revalidatePath(`/admin/students/${studentId}`);
  return { error: null };
}

export async function deleteSchool(studentId: string, schoolId: string) {
  await requireTeacher();

  await db.delete(schoolRecords).where(and(eq(schoolRecords.id, schoolId), eq(schoolRecords.studentId, studentId)));
  revalidatePath(`/admin/students/${studentId}`);
}

export async function addExam(studentId: string, formData: FormData): Promise<FieldResult> {
  await requireTeacher();

  const built = buildExam(Object.fromEntries(Array.from(formData.entries()).map(([k, v]) => [k, String(v)])) as unknown as ExamInput);
  if (!built.ok) return { error: built.error };

  const [existingMax] = await db
    .select({ max: examRecords.sortOrder })
    .from(examRecords)
    .where(eq(examRecords.studentId, studentId))
    .orderBy(desc(examRecords.sortOrder))
    .limit(1);

  await db.insert(examRecords).values({ studentId, sortOrder: (existingMax?.max ?? -1) + 1, ...built.value });

  revalidatePath(`/admin/students/${studentId}`);
  return { error: null };
}

export async function updateExamField(
  studentId: string,
  examId: string,
  field: string,
  value: string
): Promise<FieldResult> {
  await requireTeacher();

  const [row] = await db
    .select()
    .from(examRecords)
    .where(and(eq(examRecords.id, examId), eq(examRecords.studentId, studentId)))
    .limit(1);
  if (!row) return { error: "Exam record not found" };

  const edited = applyExamEdit(row, field, value);
  if (!edited.ok) return { error: edited.error };

  await db
    .update(examRecords)
    .set(edited.value)
    .where(and(eq(examRecords.id, examId), eq(examRecords.studentId, studentId)));

  revalidatePath(`/admin/students/${studentId}`);
  return { error: null };
}

export async function deleteExam(studentId: string, examId: string) {
  await requireTeacher();

  await db.delete(examRecords).where(and(eq(examRecords.id, examId), eq(examRecords.studentId, studentId)));
  revalidatePath(`/admin/students/${studentId}`);
}

export type CreateStudentState = { error: string | null; values?: Record<string, string> };

function formValues(formData: FormData): Record<string, string> {
  return Object.fromEntries(Array.from(formData.entries()).map(([k, v]) => [k, String(v)]));
}

export async function createStudent(_prevState: CreateStudentState, formData: FormData): Promise<CreateStudentState> {
  const values = formValues(formData);
  delete values.loginPassword; // never echo a password back into retained form state

  const user = await getCurrentUser();
  if (!user || user.role !== "teacher") {
    return { error: "Only a teacher can add a student.", values };
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const grade = String(formData.get("grade") ?? "").trim();
  const photoInitials = String(formData.get("photoInitials") ?? "").trim();

  if (!fullName || !grade || !photoInitials) {
    return { error: "Full name, grade, and initials are required.", values };
  }

  const profileValues: Record<string, string | number> = {};
  for (const field of getStudentFieldDefs()) {
    const raw = formData.get(field.key);
    if (raw === null) continue;
    profileValues[field.key] = field.widget === "number" ? Number(raw) || 0 : String(raw);
  }

  const gpa = profileValues["gpa"];
  if (typeof gpa === "number" && (gpa < 0 || gpa > 5)) {
    return { error: "GPA must be between 0 and 5.", values };
  }
  const graduatingClassSize = profileValues["graduatingClassSize"];
  if (typeof graduatingClassSize === "number" && graduatingClassSize < 0) {
    return { error: "Graduating class size can't be negative.", values };
  }

  const createLogin = formData.get("createLogin") === "on";
  const loginEmail = String(formData.get("loginEmail") ?? "").trim().toLowerCase();
  const loginPassword = String(formData.get("loginPassword") ?? "");

  if (createLogin) {
    if (!loginEmail || !loginPassword) {
      return { error: "Login email and password are required to create a login.", values };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail)) {
      return { error: "Enter a valid email address.", values };
    }
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, loginEmail)).limit(1);
    if (existing[0]) {
      return { error: "That email is already in use.", values };
    }
  }

  let newStudentId: string;
  try {
    newStudentId = await db.transaction(async (tx) => {
      let newUserId: string | undefined;
      if (createLogin) {
        const [userRow] = await tx
          .insert(users)
          .values({
            email: loginEmail,
            passwordHash: await hashPassword(loginPassword),
            role: "student",
            fullName,
          })
          .returning();
        newUserId = userRow.id;
      }

      const [studentRow] = await tx
        .insert(students)
        .values({ fullName, grade, photoInitials, userId: newUserId })
        .returning();

      await tx.insert(commonAppProfiles).values({ studentId: studentRow.id, ...profileValues });

      await tx.insert(studentDocuments).values(
        STANDARD_DOCUMENT_NAMES.map((name) => ({
          studentId: studentRow.id,
          name,
          status: "missing" as const,
        }))
      );

      return studentRow.id;
    });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "23505") {
      return { error: "That email is already in use.", values };
    }
    throw err;
  }

  revalidatePath("/admin");
  redirect(`/admin/students/${newStudentId}`);
}
