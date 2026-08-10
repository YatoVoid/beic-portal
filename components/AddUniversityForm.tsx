"use client";

import { useState, useTransition } from "react";
import { DynamicField } from "./DynamicField";
import type { StudentFieldDef } from "@/lib/student-fields-shared";
import { addUniversityApplication } from "@/lib/server/actions";

export function AddUniversityForm({ studentId, fields }: { studentId: string; fields: StudentFieldDef[] }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-fit rounded-md border border-line px-3 py-1.5 text-sm font-medium hover:border-ink"
      >
        Add university
      </button>
    );
  }

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          await addUniversityApplication(studentId, formData);
          setOpen(false);
        });
      }}
      className="flex flex-col gap-3 rounded-lg border border-line bg-paper-raised p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((f) => (
          <DynamicField
            key={f.key}
            name={f.key}
            label={f.label}
            widget={f.widget}
            options={f.options}
            mono={f.mono}
            required={f.key === "name"}
          />
        ))}
      </div>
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
          onClick={() => setOpen(false)}
          className="rounded-md border border-line px-3 py-1.5 text-sm text-ink-soft"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
