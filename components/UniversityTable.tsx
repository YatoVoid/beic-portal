"use client";

import type { ApplicationCycle, ApplicationStatus, UniversityApplication } from "@/lib/types";
import type { StudentFieldDef } from "@/lib/student-fields-shared";
import { useSession } from "./SessionContext";
import { APP_STATUS_STYLE, ApplicationStatusBadge } from "./StatusBadge";
import { AddUniversityForm } from "./AddUniversityForm";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { updateUniversityApplication, deleteUniversityApplication } from "@/lib/server/actions";

const CYCLES: ApplicationCycle[] = ["RD", "REA", "EA", "ED", "Rolling"];
const STATUSES: ApplicationStatus[] = ["Not Started", "In Process", "Applied"];

export function UniversityTable({
  studentId,
  universities,
  fields,
}: {
  studentId: string;
  universities: UniversityApplication[];
  fields: StudentFieldDef[];
}) {
  const { role } = useSession();
  const canEdit = role === "teacher";

  return (
    <div className="flex flex-col gap-3">
      {universities.length === 0 && <p className="text-sm text-ink-soft italic">No universities added yet.</p>}

      {universities.map((u) => (
        <div
          key={u.id}
          className="flex flex-col gap-3 rounded-lg border border-line bg-paper-raised p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h4 className="font-display text-sm font-bold">{u.name}</h4>
            <p className="font-mono text-xs text-ink-soft">Due {u.dueDate}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEdit ? (
              <select
                value={u.cycle}
                onChange={(e) => updateUniversityApplication(studentId, u.id, { cycle: e.target.value as ApplicationCycle })}
                className="rounded-md border border-line bg-paper px-2 py-1 text-xs font-medium"
              >
                {CYCLES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            ) : (
              <span className="rounded-md border border-line px-2 py-1 text-xs font-medium">{u.cycle}</span>
            )}

            {canEdit ? (
              <select
                value={u.status}
                onChange={(e) => updateUniversityApplication(studentId, u.id, { status: e.target.value as ApplicationStatus })}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${APP_STATUS_STYLE[u.status]}`}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            ) : (
              <ApplicationStatusBadge status={u.status} />
            )}

            {canEdit && (
              <ConfirmDeleteButton
                label="Remove"
                confirmLabel="Remove this application?"
                onDelete={() => deleteUniversityApplication(studentId, u.id)}
              />
            )}
          </div>
        </div>
      ))}

      {canEdit && <AddUniversityForm studentId={studentId} fields={fields} />}
    </div>
  );
}
