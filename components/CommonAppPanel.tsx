"use client";

import type { Student } from "@/lib/types";
import { useSession } from "./SessionContext";
import { EditableField } from "./EditableField";
import { SiblingsEditor } from "./SiblingsEditor";
import { ExamRecords } from "./ExamRecords";
import { SchoolHistory } from "./SchoolHistory";
import { updateCommonAppField } from "@/lib/server/actions";

function SectionLabel({ children }: { children: string }) {
  return (
    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-green-deep">{children}</h3>
  );
}

export function CommonAppPanel({ student }: { student: Student }) {
  const { role } = useSession();
  const app = student.commonApp;
  const teacherOnly = role === "teacher";

  const save = (field: string) => (value: string) => updateCommonAppField(student.id, field, value);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <SectionLabel>Section A, personal information</SectionLabel>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <EditableField label="Date of birth" value={app.dob} editable={teacherOnly} onSave={save("dob")} type="date" />
          <EditableField label="Home address" value={app.homeAddress} editable onSave={save("homeAddress")} />
          <EditableField label="Phone" value={app.phone} editable onSave={save("phone")} mono />
          <EditableField label="Languages" value={app.languages} editable onSave={save("languages")} />
          <EditableField
            label="U.S. visa number"
            value={app.visaNumber ?? ""}
            editable
            onSave={save("visaNumber")}
            mono
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Section B, family information</SectionLabel>
        <div className="max-w-xs">
          <EditableField
            label="Parents' marital status"
            value={app.parentsMaritalStatus}
            editable={teacherOnly}
            onSave={save("parentsMaritalStatus")}
          />
        </div>
        {!teacherOnly && <p className="text-xs text-ink-soft">Managed by your counselor</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ParentCard label="Mother / Parent 1" prefix="mother" parent={app.mother} editable={teacherOnly} save={save} />
          <ParentCard label="Father / Parent 2" prefix="father" parent={app.father} editable={teacherOnly} save={save} />
        </div>
        <SiblingsEditor studentId={student.id} siblings={app.siblings} editable={teacherOnly} />
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Section C, academic information</SectionLabel>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <EditableField
            label="High school"
            value={app.highSchoolName}
            editable={teacherOnly}
            onSave={save("highSchoolName")}
          />
          <EditableField
            label="Graduation date"
            value={app.graduationDate}
            editable={teacherOnly}
            onSave={save("graduationDate")}
            type="date"
          />
          <EditableField
            label="Graduating class size"
            value={String(app.graduatingClassSize)}
            editable={teacherOnly}
            onSave={save("graduatingClassSize")}
            mono
          />
          <EditableField
            label="Cumulative GPA"
            value={app.gpa.toFixed(2)}
            editable={teacherOnly}
            onSave={save("gpa")}
            mono
          />
          <EditableField
            label="GPA type"
            value={app.gpaType}
            editable={teacherOnly}
            onSave={save("gpaType")}
            options={["weighted", "unweighted"]}
          />
          <EditableField
            label="Career interest"
            value={app.careerInterest}
            editable={teacherOnly}
            onSave={save("careerInterest")}
          />
        </div>
        <SchoolHistory studentId={student.id} schools={app.schools} editable={teacherOnly} />
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Section D, transcript and examinations</SectionLabel>
        <ExamRecords studentId={student.id} exams={app.exams ?? []} editable={teacherOnly} />
      </section>
    </div>
  );
}

function ParentCard({
  label,
  prefix,
  parent,
  editable,
  save,
}: {
  label: string;
  prefix: "mother" | "father";
  parent: Student["commonApp"]["mother"];
  editable: boolean;
  save: (field: string) => (value: string) => Promise<{ error: string | null }>;
}) {
  const field = (name: string, text: string, key: keyof typeof parent, mono = false) => (
    <EditableField
      label={text}
      value={parent[key] ?? ""}
      editable={editable}
      onSave={save(`${prefix}${name}`)}
      mono={mono}
    />
  );

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line p-3">
      <p className="text-xs font-medium text-ink-soft">{label}</p>
      <div className="grid grid-cols-2 gap-3">
        {field("FirstName", "First name", "firstName")}
        {field("Surname", "Surname", "surname")}
        {field("Occupation", "Occupation", "occupation")}
        {field("EducationLevel", "Education level", "educationLevel")}
        {field("Institution", "Institution", "institution")}
        {field("Phone", "Phone", "phone", true)}
      </div>
      {field("Email", "Email", "email", true)}
    </div>
  );
}
