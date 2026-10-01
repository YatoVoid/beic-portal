"use client";

import { useState } from "react";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { useSession } from "./SessionContext";
import { deleteStudent } from "@/lib/server/actions";

export function DeleteStudentSection({ studentId, fullName }: { studentId: string; fullName: string }) {
  const { role } = useSession();
  const [error, setError] = useState<string | null>(null);
  if (role !== "teacher") return null;

  return (
    <section className="mt-10 flex flex-col gap-3 rounded-xl border border-rust/40 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-ink">Delete student</h2>
        <p className="mt-0.5 text-sm break-words text-ink-soft">
          Removes {fullName}, their login, applications, activities, and uploaded documents. This can&apos;t be undone.
        </p>
        {error && <p className="mt-1 text-xs text-rust">{error}</p>}
      </div>
      <div className="shrink-0">
        <ConfirmDeleteButton
          label="Delete student"
          confirmLabel="Delete this student?"
          onDelete={async () => {
            const result = await deleteStudent(studentId);
            if (result?.error) setError(result.error);
          }}
        />
      </div>
    </section>
  );
}
