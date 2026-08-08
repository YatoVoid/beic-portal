"use client";

import { useMemo, useState } from "react";
import type { Student } from "@/lib/types";
import { missingDocumentCount, notStartedCount } from "@/lib/derive";
import { StudentCard } from "./StudentCard";

export function StudentDirectory({ students }: { students: Student[] }) {
  const [query, setQuery] = useState("");
  const [missingDocsOnly, setMissingDocsOnly] = useState(false);
  const [notStartedOnly, setNotStartedOnly] = useState(false);

  const filtered = useMemo(() => {
    return students.filter((s) => {
      if (query && !s.fullName.toLowerCase().includes(query.toLowerCase())) return false;
      if (missingDocsOnly && missingDocumentCount(s) === 0) return false;
      if (notStartedOnly && notStartedCount(s) === 0) return false;
      return true;
    });
  }, [students, query, missingDocsOnly, notStartedOnly]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          placeholder="Search students"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-lg border border-line bg-paper-raised px-3 py-2 text-sm placeholder:text-ink-soft focus-visible:border-ink sm:max-w-xs"
        />
        <div className="flex flex-wrap gap-2">
          <FilterToggle label="Missing documents" active={missingDocsOnly} onClick={() => setMissingDocsOnly((v) => !v)} />
          <FilterToggle label="Not started" active={notStartedOnly} onClick={() => setNotStartedOnly((v) => !v)} />
        </div>
      </div>

      <p className="mt-4 text-sm text-ink-soft">
        {filtered.length} of {students.length} students
      </p>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((s) => (
          <StudentCard key={s.id} student={s} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="mt-10 text-center text-sm text-ink-soft">No students match those filters.</p>
      )}
    </div>
  );
}

function FilterToggle({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
        active ? "border-ink bg-ink text-paper" : "border-line bg-paper-raised text-ink-soft hover:border-ink hover:text-ink"
      }`}
    >
      {label}
    </button>
  );
}
