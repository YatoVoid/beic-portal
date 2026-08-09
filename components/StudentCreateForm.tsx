"use client";

import { DynamicField } from "./DynamicField";
import type { StudentFieldDef } from "@/lib/student-fields-shared";
import { STUDENT_FIELD_SECTIONS } from "@/lib/student-fields-shared";

async function noopAction() {}

export function StudentCreateForm({
  fields,
  action = noopAction,
  pending = false,
  error = null,
}: {
  fields: StudentFieldDef[];
  action?: (formData: FormData) => void;
  pending?: boolean;
  error?: string | null;
}) {
  const bySection = STUDENT_FIELD_SECTIONS.map((section) => ({
    section,
    fields: fields.filter((f) => f.section === section),
  })).filter((g) => g.fields.length > 0);

  return (
    <form action={action} className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-green-deep">Identity</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <DynamicField name="fullName" label="Full name" widget="text" required />
          <DynamicField name="grade" label="Grade" widget="text" required />
          <DynamicField name="photoInitials" label="Initials" widget="text" required />
        </div>
      </section>

      {bySection.map(({ section, fields: sectionFields }) => (
        <section key={section} className="flex flex-col gap-4">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-green-deep">{section}</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sectionFields.map((f) => (
              <DynamicField
                key={f.key}
                name={f.key}
                label={f.label}
                widget={f.widget}
                options={f.options}
                mono={f.mono}
              />
            ))}
          </div>
        </section>
      ))}

      {error && <p className="text-sm text-rust">{error}</p>}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-green px-4 py-2 text-sm font-semibold text-ink disabled:opacity-60"
        >
          {pending ? "Creating…" : "Create student"}
        </button>
      </div>
    </form>
  );
}
