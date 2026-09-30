export type Role = "teacher" | "student";

export type ApplicationCycle = "RD" | "REA" | "EA" | "ED" | "Rolling";
export type ApplicationStatus = "Not Started" | "In Process" | "Applied";
export type DocumentStatus = "missing" | "uploaded";
export type ActivityType = "Extracurricular" | "Supercurricular" | "Honors/Awards";

export interface Parent {
  firstName: string;
  surname: string;
  formerSurname?: string;
  email: string;
  phone: string;
  occupation: string;
  educationLevel: string;
  institution: string;
}

export interface Sibling {
  id?: string;
  firstName: string;
  surname: string;
  dob: string;
  gradeOrYear: string;
  school: string;
}

export interface SchoolRecord {
  id?: string;
  schoolName: string;
  cityCountry: string;
  curriculum: string;
  fromDate: string;
  toDate: string;
  subjects: string[];
}

export interface ExamRow {
  subject: string;
  date: string;
  score: string;
}

export interface ExamRecord {
  id: string;
  kind: "SAT" | "IELTS" | "TOEFL" | "OTHER";
  label: string;
  date: string;
  score: string;
  detail: Record<string, string | number> | null;
}

export interface CommonApp {
  dateCompleted: string;
  dob: string;
  homeAddress: string;
  phone: string;
  languages: string;
  visaNumber?: string;
  visaIssued?: string;
  parentsMaritalStatus: string;
  mother: Parent;
  father: Parent;
  siblings: Sibling[];
  highSchoolEntry: string;
  graduationDate: string;
  highSchoolName: string;
  graduatingClassSize: number;
  gpa: number;
  gpaType: "weighted" | "unweighted";
  careerInterest: string;
  schools: SchoolRecord[];
  sat: ExamRow[];
  ielts: { listening: number; reading: number; writing: number; speaking: number; overall: number; date: string; trf: string } | null;
  toefl: { reading: number; listening: number; speaking: number; writing: number; total: number; date: string } | null;
  otherExams: ExamRow[];
  exams?: ExamRecord[];
}

export interface Activity {
  id: string;
  type: ActivityType;
  position: string;
  organization: string;
  periodLabel: string;
  from: string;
  to: string;
  description: string;
}

export interface UniversityApplication {
  id: string;
  name: string;
  cycle: ApplicationCycle;
  status: ApplicationStatus;
  dueDate: string;
}

export interface StudentDocument {
  id: string;
  name: string;
  status: DocumentStatus;
  uploadedAt?: string;
  fileName?: string;
}

export interface Student {
  id: string;
  fullName: string;
  grade: string;
  photoInitials: string;
  avatarUrl: string | null;
  commonApp: CommonApp;
  activities: Activity[];
  universities: UniversityApplication[];
  documents: StudentDocument[];
}
