"use client";

import { useState } from "react";
import type { Student } from "@/lib/types";
import type { StudentFieldDef } from "@/lib/student-fields-shared";
import { ActivityTable } from "./ActivityTable";
import { UniversityTable } from "./UniversityTable";
import { DocumentsPanel } from "./DocumentsPanel";

const TABS = ["Activity", "University", "Documents"] as const;
type Tab = (typeof TABS)[number];

export function StudentTabs({
  student,
  activityFields,
  universityFields,
  documentFields,
}: {
  student: Student;
  activityFields: StudentFieldDef[];
  universityFields: StudentFieldDef[];
  documentFields: StudentFieldDef[];
}) {
  const [tab, setTab] = useState<Tab>("Activity");

  return (
    <div className="mt-6">
      <div className="flex gap-1 border-b border-line" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`relative px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === t ? "text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {t}
            {tab === t && (
              <svg
                viewBox="0 0 16 8"
                className="absolute -bottom-[5px] left-1/2 h-2 w-4 -translate-x-1/2 text-green"
                fill="currentColor"
              >
                <path d="M0 0l8 8 8-8z" />
              </svg>
            )}
          </button>
        ))}
      </div>

      <div className="pt-6">
        {tab === "Activity" && (
          <ActivityTable studentId={student.id} activities={student.activities} fields={activityFields} />
        )}
        {tab === "University" && (
          <UniversityTable studentId={student.id} universities={student.universities} fields={universityFields} />
        )}
        {tab === "Documents" && (
          <DocumentsPanel studentId={student.id} documents={student.documents} fields={documentFields} />
        )}
      </div>
    </div>
  );
}
