"use client";

import { useState } from "react";
import type { ApplicationCycle, ApplicationStatus, UniversityApplication } from "@/lib/types";
import { useRole } from "./RoleContext";
import { ApplicationStatusBadge } from "./StatusBadge";

const CYCLES: ApplicationCycle[] = ["RD", "REA", "EA", "ED", "Rolling"];
const STATUSES: ApplicationStatus[] = ["Not Started", "In Process", "Applied"];

export function UniversityTable({ universities }: { universities: UniversityApplication[] }) {
  const { role } = useRole();
  const [rows, setRows] = useState(universities);
  const canEdit = role === "teacher";

  const update = (id: string, patch: Partial<UniversityApplication>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  if (rows.length === 0) {
    return <p className="text-sm text-ink-soft italic">No universities added yet.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.map((u) => (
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
                onChange={(e) => update(u.id, { cycle: e.target.value as ApplicationCycle })}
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
                onChange={(e) => update(u.id, { status: e.target.value as ApplicationStatus })}
                className="rounded-md border border-line bg-paper px-2 py-1 text-xs font-medium"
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
          </div>
        </div>
      ))}
    </div>
  );
}
