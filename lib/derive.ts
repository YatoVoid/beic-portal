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

export function dueSoonCount(student: Student, withinDays = 14): number {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + withinDays);
  return student.universities.filter((u) => {
    if (u.status === "Applied" || !u.dueDate) return false;
    const due = new Date(u.dueDate);
    return !Number.isNaN(due.getTime()) && due <= cutoff;
  }).length;
}
