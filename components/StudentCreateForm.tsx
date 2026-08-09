"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { DynamicField } from "./DynamicField";
import type { StudentFieldDef } from "@/lib/student-fields-shared";
import { STUDENT_FIELD_SECTIONS } from "@/lib/student-fields-shared";
import { createStudent, type CreateStudentState } from "@/lib/server/actions";

const initialState: CreateStudentState = { error: null };

export function StudentCreateForm({ fields }: { fields: StudentFieldDef[] }) {
  const [state, formAction, pending] = useActionState(createStudent, initialState);

  // React 19 form actions reset uncontrolled fields after every submission,
  // success or failure. Remount inputs with the resubmitted values on
  // failure so a single bad field doesn't wipe the whole form.
  const [generation, setGeneration] = useState(0);
  const seenState = useRef(state);
  useEffect(() => {
    if (seenState.current !== state) {
      seenState.current = state;
      setGeneration((g) => g + 1);
    }
  }, [state]);

  const valueFor = (key: string) => state.values?.[key] ?? "";

  const [showLogin, setShowLogin] = useState(state.values?.createLogin === "on");

  const bySection = STUDENT_FIELD_SECTIONS.map((section) => ({
    section,
    fields: fields.filter((f) => f.section === section),
  })).filter((g) => g.fields.length > 0);

  return (
    <form action={formAction} className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-green-deep">Identity</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <DynamicField
            key={`fullName-${generation}`}
            name="fullName"
            label="Full name"
            widget="text"
            required
            defaultValue={valueFor("fullName")}
          />
          <DynamicField
            key={`grade-${generation}`}
            name="grade"
            label="Grade"
            widget="text"
            required
            defaultValue={valueFor("grade")}
          />
          <DynamicField
            key={`photoInitials-${generation}`}
            name="photoInitials"
            label="Initials"
            widget="text"
            required
            defaultValue={valueFor("photoInitials")}
          />
        </div>
      </section>

      {bySection.map(({ section, fields: sectionFields }) => (
        <section key={section} className="flex flex-col gap-4">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-green-deep">{section}</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sectionFields.map((f) => (
              <DynamicField
                key={`${f.key}-${generation}`}
                name={f.key}
                label={f.label}
                widget={f.widget}
                options={f.options}
                mono={f.mono}
                defaultValue={valueFor(f.key)}
              />
            ))}
          </div>
        </section>
      ))}

      <section className="flex flex-col gap-4">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-green-deep">Portal access</h3>
        <label className="flex items-center gap-2 text-sm">
          <input
            key={`createLogin-${generation}`}
            type="checkbox"
            name="createLogin"
            defaultChecked={showLogin}
            onChange={(e) => setShowLogin(e.target.checked)}
            className="h-4 w-4 rounded border-line"
          />
          Create a login for this student
        </label>
        {showLogin && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Email</span>
              <input
                key={`loginEmail-${generation}`}
                type="email"
                name="loginEmail"
                defaultValue={valueFor("loginEmail")}
                className="w-full rounded-md border border-line bg-paper px-2.5 py-1.5 text-sm focus-visible:border-ink"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Password</span>
              <input
                type="password"
                name="loginPassword"
                className="w-full rounded-md border border-line bg-paper px-2.5 py-1.5 text-sm focus-visible:border-ink"
              />
            </label>
          </div>
        )}
      </section>

      {state.error && <p className="text-sm text-rust">{state.error}</p>}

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
