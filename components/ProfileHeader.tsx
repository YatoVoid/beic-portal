"use client";

import { useState } from "react";
import type { Student } from "@/lib/types";
import { Avatar } from "./Avatar";
import { CommonAppPanel } from "./CommonAppPanel";

export function ProfileHeader({ student }: { student: Student }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-line bg-paper-raised">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar initials={student.photoInitials} size="lg" />
          <div>
            <h1 className="font-display text-xl font-extrabold tracking-tight">{student.fullName}</h1>
            <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-ink-soft">
              <Stat label="Grade" value={student.grade} />
              <Stat label="GPA" value={`${student.commonApp.gpa.toFixed(1)} ${student.commonApp.gpaType}`} />
              {student.commonApp.sat[0] && <Stat label="SAT" value={student.commonApp.sat[0].score} />}
              {student.commonApp.ielts && <Stat label="IELTS" value={student.commonApp.ielts.overall.toFixed(1)} />}
            </dl>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex items-center gap-1.5 self-start rounded-full border border-line px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-ink sm:self-center"
        >
          {expanded ? "Hide full application" : "View all data"}
          <svg
            viewBox="0 0 20 20"
            className={`h-3.5 w-3.5 text-green-deep transition-transform ${expanded ? "-rotate-90" : "rotate-90"}`}
            fill="none"
          >
            <path d="M4 3l8 7-8 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {expanded && (
        <div className="border-t border-line p-5">
          <CommonAppPanel student={student} />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="font-mono font-medium text-ink">{value}</dd>
    </div>
  );
}
