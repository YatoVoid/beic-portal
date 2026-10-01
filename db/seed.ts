import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "./index";
import {
  users,
  students,
  commonAppProfiles,
  siblings,
  examRecords,
  schoolRecords,
  activities,
  universityApplications,
  studentDocuments,
} from "./schema";
import { students as mockStudents } from "../lib/data";

async function main() {
  // The seed creates logins with published passwords, so it must never run against a real database.
  const existing = await db.select({ id: users.id }).from(users).limit(1);
  if (process.env.NODE_ENV === "production" || existing.length) {
    console.error("refusing to seed: NODE_ENV is production or the database already has users");
    process.exit(1);
  }

  console.log("seeding...");

  const [teacher] = await db
    .insert(users)
    .values({
      email: "murad@beic.az",
      passwordHash: await bcrypt.hash("beicteacher", 10),
      role: "teacher",
      fullName: "Murad",
    })
    .returning();

  const [nihatUser] = await db
    .insert(users)
    .values({
      email: "nihat@beic.az",
      passwordHash: await bcrypt.hash("beicstudent", 10),
      role: "student",
      fullName: "Nihat Muradli",
    })
    .returning();

  for (const s of mockStudents) {
    const [studentRow] = await db
      .insert(students)
      .values({
        userId: s.id === "nihat-muradli" ? nihatUser.id : null,
        fullName: s.fullName,
        grade: s.grade,
        photoInitials: s.photoInitials,
      })
      .returning();

    const app = s.commonApp;
    await db.insert(commonAppProfiles).values({
      studentId: studentRow.id,
      dateCompleted: app.dateCompleted,
      dob: app.dob,
      homeAddress: app.homeAddress,
      phone: app.phone,
      languages: app.languages,
      visaNumber: app.visaNumber ?? "",
      visaIssued: app.visaIssued ?? "",
      parentsMaritalStatus: app.parentsMaritalStatus,
      motherFirstName: app.mother.firstName,
      motherSurname: app.mother.surname,
      motherEmail: app.mother.email,
      motherPhone: app.mother.phone,
      motherOccupation: app.mother.occupation,
      motherEducationLevel: app.mother.educationLevel,
      motherInstitution: app.mother.institution,
      fatherFirstName: app.father.firstName,
      fatherSurname: app.father.surname,
      fatherEmail: app.father.email,
      fatherPhone: app.father.phone,
      fatherOccupation: app.father.occupation,
      fatherEducationLevel: app.father.educationLevel,
      fatherInstitution: app.father.institution,
      highSchoolEntry: app.highSchoolEntry,
      graduationDate: app.graduationDate,
      highSchoolName: app.highSchoolName,
      graduatingClassSize: app.graduatingClassSize,
      gpa: String(app.gpa),
      gpaType: app.gpaType,
      careerInterest: app.careerInterest,
    });

    if (app.siblings.length > 0) {
      await db.insert(siblings).values(
        app.siblings.map((sib) => ({
          studentId: studentRow.id,
          firstName: sib.firstName,
          surname: sib.surname,
          dob: sib.dob,
          gradeOrYear: sib.gradeOrYear,
          school: sib.school,
        }))
      );
    }

    if (app.schools.length > 0) {
      await db.insert(schoolRecords).values(
        app.schools.map((school, i) => ({ studentId: studentRow.id, sortOrder: i, ...school }))
      );
    }

    const examRows = [
      ...app.sat.map((row) => ({
        studentId: studentRow.id,
        kind: "SAT" as const,
        label: row.subject,
        date: row.date,
        score: row.score,
        detail: null,
      })),
      ...app.otherExams.map((row) => ({
        studentId: studentRow.id,
        kind: "OTHER" as const,
        label: row.subject,
        date: row.date,
        score: row.score,
        detail: null,
      })),
      ...(app.ielts
        ? [
            {
              studentId: studentRow.id,
              kind: "IELTS" as const,
              label: "IELTS",
              date: app.ielts.date,
              score: app.ielts.overall.toFixed(1),
              detail: app.ielts,
            },
          ]
        : []),
      ...(app.toefl
        ? [
            {
              studentId: studentRow.id,
              kind: "TOEFL" as const,
              label: "TOEFL",
              date: app.toefl.date,
              score: String(app.toefl.total),
              detail: app.toefl,
            },
          ]
        : []),
    ].map((row, i) => ({ ...row, sortOrder: i }));
    if (examRows.length > 0) await db.insert(examRecords).values(examRows);

    if (s.activities.length > 0) {
      await db.insert(activities).values(
        s.activities.map((a, i) => ({
          studentId: studentRow.id,
          type: a.type,
          position: a.position,
          organization: a.organization,
          periodLabel: a.periodLabel,
          fromDate: a.from,
          toDate: a.to,
          description: a.description,
          sortOrder: i,
        }))
      );
    }

    if (s.universities.length > 0) {
      await db.insert(universityApplications).values(
        s.universities.map((u, i) => ({
          studentId: studentRow.id,
          name: u.name,
          cycle: u.cycle,
          status: u.status,
          dueDate: u.dueDate,
          sortOrder: i,
        }))
      );
    }

    if (s.documents.length > 0) {
      await db.insert(studentDocuments).values(
        s.documents.map((d, i) => ({
          studentId: studentRow.id,
          name: d.name,
          status: d.status,
          fileName: d.fileName ?? null,
          uploadedAt: d.uploadedAt ? new Date(d.uploadedAt) : null,
          sortOrder: i,
        }))
      );
    }
  }

  console.log("done.");
  console.log(`teacher login: ${teacher.email} / beicteacher`);
  console.log(`student login: ${nihatUser.email} / beicstudent`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
