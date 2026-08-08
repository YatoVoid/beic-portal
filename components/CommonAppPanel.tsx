"use client";

import { useState } from "react";
import type { Student } from "@/lib/types";
import { useRole } from "./RoleContext";
import { EditableField } from "./EditableField";

function SectionLabel({ children }: { children: string }) {
  return (
    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-green-deep">{children}</h3>
  );
}

export function CommonAppPanel({ student }: { student: Student }) {
  const { role } = useRole();
  const [app, setApp] = useState(student.commonApp);
  const teacherOnly = role === "teacher";

  const set = <K extends keyof typeof app>(key: K, value: (typeof app)[K]) =>
    setApp((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <SectionLabel>Section A, personal information</SectionLabel>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <EditableField label="Date of birth" value={app.dob} editable={teacherOnly} onSave={(v) => set("dob", v)} />
          <EditableField
            label="Home address"
            value={app.homeAddress}
            editable
            onSave={(v) => set("homeAddress", v)}
          />
          <EditableField label="Phone" value={app.phone} editable onSave={(v) => set("phone", v)} mono />
          <EditableField label="Languages" value={app.languages} editable onSave={(v) => set("languages", v)} />
          <EditableField
            label="U.S. visa number"
            value={app.visaNumber ?? ""}
            editable
            onSave={(v) => set("visaNumber", v)}
            mono
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Section B, family information</SectionLabel>
        <p className="text-xs text-ink-soft">
          {app.parentsMaritalStatus} · Managed by your counselor
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ParentCard label="Mother / Parent 1" parent={app.mother} />
          <ParentCard label="Father / Parent 2" parent={app.father} />
        </div>
        {app.siblings.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[420px] text-sm">
              <thead className="bg-paper text-left text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Date of birth</th>
                  <th className="px-3 py-2 font-medium">Grade / year</th>
                  <th className="px-3 py-2 font-medium">School</th>
                </tr>
              </thead>
              <tbody>
                {app.siblings.map((s, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="px-3 py-2">
                      {s.firstName} {s.surname}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{s.dob}</td>
                    <td className="px-3 py-2">{s.gradeOrYear}</td>
                    <td className="px-3 py-2">{s.school}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Section C, academic information</SectionLabel>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <EditableField
            label="High school"
            value={app.highSchoolName}
            editable={teacherOnly}
            onSave={(v) => set("highSchoolName", v)}
          />
          <EditableField
            label="Graduation date"
            value={app.graduationDate}
            editable={teacherOnly}
            onSave={(v) => set("graduationDate", v)}
            mono
          />
          <EditableField
            label="Graduating class size"
            value={String(app.graduatingClassSize)}
            editable={teacherOnly}
            onSave={(v) => set("graduatingClassSize", Number(v) || 0)}
            mono
          />
          <EditableField
            label="Cumulative GPA"
            value={app.gpa.toFixed(2)}
            editable={teacherOnly}
            onSave={(v) => set("gpa", Number(v) || 0)}
            mono
          />
          <EditableField
            label="GPA type"
            value={app.gpaType}
            editable={teacherOnly}
            onSave={(v) => set("gpaType", v === "weighted" ? "weighted" : "unweighted")}
          />
          <EditableField
            label="Career interest"
            value={app.careerInterest}
            editable={teacherOnly}
            onSave={(v) => set("careerInterest", v)}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Section D, transcript and examinations</SectionLabel>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {app.sat.map((row, i) => (
            <ExamRow key={i} label={`SAT, ${row.date}`} value={row.score} />
          ))}
          {app.ielts && <ExamRow label={`IELTS overall, ${app.ielts.date}`} value={app.ielts.overall.toFixed(1)} />}
          {app.toefl && <ExamRow label={`TOEFL total, ${app.toefl.date}`} value={String(app.toefl.total)} />}
          {app.sat.length === 0 && !app.ielts && !app.toefl && (
            <p className="text-sm text-ink-soft italic">No exam records yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function ParentCard({ label, parent }: { label: string; parent: Student["commonApp"]["mother"] }) {
  return (
    <div className="rounded-lg border border-line p-3">
      <p className="text-xs font-medium text-ink-soft">{label}</p>
      <p className="mt-1 text-sm font-semibold">
        {parent.firstName} {parent.surname}
      </p>
      <p className="text-sm text-ink-soft">{parent.occupation}</p>
      <p className="text-xs text-ink-soft">{parent.educationLevel}{parent.institution ? `, ${parent.institution}` : ""}</p>
      <p className="mt-1 font-mono text-xs">{parent.email}</p>
      <p className="font-mono text-xs">{parent.phone}</p>
    </div>
  );
}

function ExamRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
      <span className="text-sm text-ink-soft">{label}</span>
      <span className="font-mono text-sm font-semibold">{value}</span>
    </div>
  );
}
