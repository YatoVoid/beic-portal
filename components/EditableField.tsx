"use client";

import { useState } from "react";

export function EditableField({
  label,
  value,
  editable,
  onSave,
  mono = false,
}: {
  label: string;
  value: string;
  editable: boolean;
  onSave: (next: string) => void;
  mono?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (editing) {
    return (
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium text-ink-soft">{label}</span>
        <div className="flex gap-1.5">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full rounded-md border border-ink bg-paper-raised px-2 py-1 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              setEditing(false);
            }}
            className="rounded-md bg-green px-2 text-xs font-semibold text-ink"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft(value);
              setEditing(false);
            }}
            className="rounded-md border border-line px-2 text-xs text-ink-soft"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col gap-0.5">
      <span className="text-xs font-medium text-ink-soft">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className={`text-sm ${mono ? "font-mono" : ""} ${value ? "" : "text-ink-soft italic"}`}>
          {value || "Not provided"}
        </span>
        {editable && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Edit ${label}`}
            className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-green-deep" fill="none">
              <path
                d="M14 3l3 3-9 9-4 1 1-4 9-9z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
