"use client";

import { useState, useTransition } from "react";
import type { SchoolRecord } from "@/lib/types";
import { CURRICULA } from "@/lib/common-app-validation";
import { EditableField } from "./EditableField";
import { DynamicField } from "./DynamicField";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { addSchool, updateSchoolField, deleteSchool } from "@/lib/server/actions";

function AddSchoolForm({ studentId }: { studentId: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-fit rounded-md border border-line px-3 py-1.5 text-sm font-medium hover:border-ink"
      >
        Add school
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(async () => {
          const result = await addSchool(studentId, formData);
          if (result.error) {
            setError(result.error);
            return;
          }
          setError(null);
          setOpen(false);
        });
      }}
      className="flex flex-col gap-3 rounded-lg border border-line bg-paper-raised p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DynamicField name="schoolName" label="School name" widget="text" required />
        <DynamicField name="cityCountry" label="City / country" widget="text" />
        <DynamicField name="curriculum" label="Curriculum" widget="select" options={[...CURRICULA]} />
        <div className="hidden sm:block" />
        <DynamicField name="fromDate" label="From" widget="date" required />
        <DynamicField name="toDate" label="To" widget="date" required allowPresent presentLabel="Currently enrolled" />
      </div>
      <DynamicField name="subjects" label="Subjects taken (comma separated)" widget="textarea" />
      {error && (
        <p role="alert" className="text-xs text-rust">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-green px-3 py-1.5 text-sm font-semibold text-ink disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add"}
        </button>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setOpen(false);
          }}
          className="rounded-md border border-line px-3 py-1.5 text-sm text-ink-soft"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export function SchoolHistory({
  studentId,
  schools,
  editable,
}: {
  studentId: string;
  schools: SchoolRecord[];
  editable: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs font-medium text-ink-soft">Schools attended</p>
      {schools.length === 0 && <p className="text-sm text-ink-soft italic">No schools recorded.</p>}

      {schools.map((s, i) => {
        const save = (field: string) => (value: string) =>
          s.id ? updateSchoolField(studentId, s.id, field, value) : undefined;
        return (
          <div key={s.id ?? i} className="flex flex-col gap-3 rounded-lg border border-line p-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <EditableField label="School name" value={s.schoolName} editable={editable} onSave={save("schoolName")} />
              <EditableField label="City / country" value={s.cityCountry} editable={editable} onSave={save("cityCountry")} />
              <EditableField
                label="Curriculum"
                value={s.curriculum}
                editable={editable}
                onSave={save("curriculum")}
                options={[...CURRICULA]}
              />
              <EditableField label="From" value={s.fromDate} editable={editable} onSave={save("fromDate")} type="date" />
              <EditableField
                label="To"
                value={s.toDate}
                editable={editable}
                onSave={save("toDate")}
                type="date"
                allowPresent
                presentLabel="Currently enrolled"
              />
            </div>
            <EditableField
              label="Subjects taken"
              value={s.subjects.join(", ")}
              editable={editable}
              onSave={save("subjects")}
              multiline
            />
            {editable && s.id && (
              <div className="flex justify-end">
                <ConfirmDeleteButton
                  label="Remove"
                  confirmLabel={`Remove ${s.schoolName}?`}
                  onDelete={() => deleteSchool(studentId, s.id!)}
                />
              </div>
            )}
          </div>
        );
      })}

      {editable && <AddSchoolForm studentId={studentId} />}
    </div>
  );
}
