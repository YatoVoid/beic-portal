"use client";

import { useState, useTransition } from "react";
import type { Sibling } from "@/lib/types";
import { EditableField } from "./EditableField";
import { DynamicField } from "./DynamicField";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { addSibling, updateSiblingField, deleteSibling } from "@/lib/server/actions";

function AddSiblingForm({ studentId }: { studentId: string }) {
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
        Add sibling
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(async () => {
          const result = await addSibling(studentId, formData);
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
        <DynamicField name="firstName" label="First name" widget="text" required />
        <DynamicField name="surname" label="Surname" widget="text" required />
        <DynamicField name="dob" label="Date of birth" widget="date" />
        <DynamicField name="gradeOrYear" label="Grade / year" widget="text" />
        <DynamicField name="school" label="School" widget="text" />
      </div>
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

export function SiblingsEditor({
  studentId,
  siblings,
  editable,
}: {
  studentId: string;
  siblings: Sibling[];
  editable: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      {siblings.length === 0 && <p className="text-sm text-ink-soft italic">No siblings recorded.</p>}

      {siblings.map((s, i) => {
        const save = (field: string) => (value: string) =>
          s.id ? updateSiblingField(studentId, s.id, field, value) : undefined;
        return (
          <div key={s.id ?? i} className="flex flex-col gap-3 rounded-lg border border-line p-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <EditableField label="First name" value={s.firstName} editable={editable} onSave={save("firstName")} />
              <EditableField label="Surname" value={s.surname} editable={editable} onSave={save("surname")} />
              <EditableField label="Date of birth" value={s.dob} editable={editable} onSave={save("dob")} type="date" />
              <EditableField label="Grade / year" value={s.gradeOrYear} editable={editable} onSave={save("gradeOrYear")} />
              <EditableField label="School" value={s.school} editable={editable} onSave={save("school")} />
            </div>
            {editable && s.id && (
              <div className="flex justify-end">
                <ConfirmDeleteButton
                  label="Remove"
                  confirmLabel={`Remove ${s.firstName}?`}
                  onDelete={() => deleteSibling(studentId, s.id!)}
                />
              </div>
            )}
          </div>
        );
      })}

      {editable && <AddSiblingForm studentId={studentId} />}
    </div>
  );
}
