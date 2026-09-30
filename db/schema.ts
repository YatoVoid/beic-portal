import { pgTable, text, integer, numeric, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["teacher", "student"] }).notNull(),
  fullName: text("full_name").notNull(),
  avatarUpdatedAt: timestamp("avatar_updated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const students = pgTable("students", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  fullName: text("full_name").notNull(),
  grade: text("grade").notNull(),
  photoInitials: text("photo_initials").notNull(),
  avatarUpdatedAt: timestamp("avatar_updated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const commonAppProfiles = pgTable("common_app_profiles", {
  studentId: uuid("student_id").primaryKey().references(() => students.id, { onDelete: "cascade" }),
  dateCompleted: text("date_completed").notNull().default(""),
  dob: text("dob").notNull().default(""),
  homeAddress: text("home_address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  languages: text("languages").notNull().default(""),
  visaNumber: text("visa_number").notNull().default(""),
  visaIssued: text("visa_issued").notNull().default(""),
  parentsMaritalStatus: text("parents_marital_status").notNull().default(""),

  motherFirstName: text("mother_first_name").notNull().default(""),
  motherSurname: text("mother_surname").notNull().default(""),
  motherEmail: text("mother_email").notNull().default(""),
  motherPhone: text("mother_phone").notNull().default(""),
  motherOccupation: text("mother_occupation").notNull().default(""),
  motherEducationLevel: text("mother_education_level").notNull().default(""),
  motherInstitution: text("mother_institution").notNull().default(""),

  fatherFirstName: text("father_first_name").notNull().default(""),
  fatherSurname: text("father_surname").notNull().default(""),
  fatherEmail: text("father_email").notNull().default(""),
  fatherPhone: text("father_phone").notNull().default(""),
  fatherOccupation: text("father_occupation").notNull().default(""),
  fatherEducationLevel: text("father_education_level").notNull().default(""),
  fatherInstitution: text("father_institution").notNull().default(""),

  highSchoolEntry: text("high_school_entry").notNull().default(""),
  graduationDate: text("graduation_date").notNull().default(""),
  highSchoolName: text("high_school_name").notNull().default(""),
  graduatingClassSize: integer("graduating_class_size").notNull().default(0),
  gpa: numeric("gpa", { precision: 4, scale: 2 }).notNull().default("0"),
  gpaType: text("gpa_type", { enum: ["weighted", "unweighted"] }).notNull().default("unweighted"),
  careerInterest: text("career_interest").notNull().default(""),
});

export const siblings = pgTable("siblings", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  firstName: text("first_name").notNull(),
  surname: text("surname").notNull(),
  dob: text("dob").notNull().default(""),
  gradeOrYear: text("grade_or_year").notNull().default(""),
  school: text("school").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const schoolRecords = pgTable("school_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  schoolName: text("school_name").notNull(),
  cityCountry: text("city_country").notNull().default(""),
  curriculum: text("curriculum").notNull().default(""),
  fromDate: text("from_date").notNull(),
  toDate: text("to_date").notNull(),
  subjects: jsonb("subjects").$type<string[]>().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const examRecords = pgTable("exam_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["SAT", "IELTS", "TOEFL", "OTHER"] }).notNull(),
  label: text("label").notNull(),
  date: text("date").notNull().default(""),
  score: text("score").notNull().default(""),
  detail: jsonb("detail"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const activities = pgTable("activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["Extracurricular", "Supercurricular", "Honors/Awards"] }).notNull(),
  position: text("position").notNull(),
  organization: text("organization").notNull(),
  periodLabel: text("period_label").notNull().default(""),
  fromDate: text("from_date").notNull().default(""),
  toDate: text("to_date").notNull().default(""),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const universityApplications = pgTable("university_applications", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  cycle: text("cycle", { enum: ["RD", "REA", "EA", "ED", "Rolling"] }).notNull().default("RD"),
  status: text("status", { enum: ["Not Started", "In Process", "Applied"] }).notNull().default("Not Started"),
  dueDate: text("due_date").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const studentDocuments = pgTable("student_documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  status: text("status", { enum: ["missing", "uploaded"] }).notNull().default("missing"),
  fileName: text("file_name"),
  storagePath: text("storage_path"),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }),
  uploadedByUserId: uuid("uploaded_by_user_id").references(() => users.id, { onDelete: "set null" }),
  sortOrder: integer("sort_order").notNull().default(0),
});
