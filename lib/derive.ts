import type { Student } from "./types";

export function missingDocumentCount(student: Student): number {
  return student.documents.filter((d) => d.status === "missing").length;
}

export function notStartedCount(student: Student): number {
  return student.universities.filter((u) => u.status === "Not Started").length;
}

export function commonAppComplete(student: Student): boolean {
  return student.commonApp.dateCompleted !== "";
}
