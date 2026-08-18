import Link from "next/link";
import type { Student } from "@/lib/types";
import { missingDocumentCount, commonAppComplete } from "@/lib/derive";
import { Avatar } from "./Avatar";

export function StudentCard({ student }: { student: Student }) {
  const missing = missingDocumentCount(student);
  const complete = commonAppComplete(student);

  return (
    <Link
      href={`/admin/students/${student.id}`}
      className="group flex items-center gap-4 rounded-xl border border-line bg-paper-raised p-4 transition-colors hover:border-ink focus-visible:border-ink"
    >
      <Avatar initials={student.photoInitials} src={student.avatarUrl} size="lg" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate font-display text-base font-bold">{student.fullName}</h3>
          <span className="shrink-0 font-mono text-xs text-ink-soft">{student.grade}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
          <span>
            {student.universities.length} {student.universities.length === 1 ? "university" : "universities"}
          </span>
          <span aria-hidden="true">·</span>
          {missing > 0 ? (
            <span className="text-rust font-medium">{missing} docs missing</span>
          ) : (
            <span className="text-green-deep font-medium">Docs complete</span>
          )}
          {!complete && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-rust font-medium">Common App incomplete</span>
            </>
          )}
        </div>
      </div>
      <svg
        viewBox="0 0 20 20"
        className="h-4 w-4 shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5"
        fill="none"
      >
        <path d="M4 3l8 7-8 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}
