"use client";

import type { Activity, ActivityType } from "@/lib/types";
import type { StudentFieldDef } from "@/lib/student-fields-shared";
import { EditableField } from "./EditableField";
import { AddActivityForm } from "./AddActivityForm";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { updateActivityField, deleteActivity } from "@/lib/server/actions";

const TYPE_BADGE_STYLE = "bg-ink/5 text-ink-soft border-line";

const TYPES: ActivityType[] = ["Extracurricular", "Supercurricular", "Honors/Awards"];

export function ActivityTable({
  studentId,
  activities,
  fields,
}: {
  studentId: string;
  activities: Activity[];
  fields: StudentFieldDef[];
}) {
  const save = (activityId: string, field: string) => (value: string) => {
    updateActivityField(studentId, activityId, field, value);
  };

  return (
    <div className="flex flex-col gap-3">
      {activities.length === 0 && <p className="text-sm text-ink-soft italic">No activities recorded yet.</p>}

      {activities.map((a) => (
        <div key={a.id} className="flex flex-col gap-3 rounded-lg border border-line bg-paper-raised p-4">
          <div className="flex items-start justify-between gap-2">
            <span
              className={`inline-flex w-fit items-center rounded-full border px-2 py-0.5 text-xs font-medium ${TYPE_BADGE_STYLE}`}
            >
              {a.type}
            </span>
            <ConfirmDeleteButton
              label="Remove"
              confirmLabel="Remove this activity?"
              onDelete={() => deleteActivity(studentId, a.id)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <EditableField label="Type" value={a.type} editable onSave={save(a.id, "type")} options={TYPES} />
            <EditableField label="Title" value={a.position} editable onSave={save(a.id, "position")} />
            <EditableField label="Organization" value={a.organization} editable onSave={save(a.id, "organization")} />
            <EditableField label="Period" value={a.periodLabel} editable onSave={save(a.id, "periodLabel")} />
            <EditableField label="From" value={a.from} editable onSave={save(a.id, "from")} mono type="month" />
            <EditableField
              label="To"
              value={a.to}
              editable
              onSave={save(a.id, "to")}
              mono
              type="month"
              allowPresent
            />
          </div>

          <EditableField
            label="Summary"
            value={a.description}
            editable
            onSave={save(a.id, "description")}
            multiline
          />
        </div>
      ))}

      <AddActivityForm studentId={studentId} fields={fields} />
    </div>
  );
}
