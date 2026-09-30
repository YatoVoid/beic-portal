"use client";

import { useState } from "react";
import { toMonthInputValue, formatMonthDisplay } from "@/lib/month";

function formatDateDisplay(value: string) {
  if (!value) return "";
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export function EditableField({
  label,
  value,
  editable,
  onSave,
  mono = false,
  type = "text",
  options,
  multiline = false,
  allowPresent = false,
  presentLabel = "Currently ongoing",
}: {
  label: string;
  value: string;
  editable: boolean;
  onSave: (next: string) => void | { error: string | null } | Promise<void | { error: string | null }>;
  mono?: boolean;
  type?: "text" | "date" | "month";
  options?: string[];
  multiline?: boolean;
  allowPresent?: boolean;
  presentLabel?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const isPresent = allowPresent && draft.trim().toLowerCase() === "present";

  async function commit() {
    setSaving(true);
    try {
      const result = await onSave(draft);
      if (result && result.error) {
        setError(result.error);
        return;
      }
      setError(null);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    const field = options ? (
      <select
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className="w-full rounded-md border border-ink bg-paper-raised px-2 py-1 text-sm"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    ) : type === "date" && !allowPresent ? (
      <input
        autoFocus
        type="date"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className="w-full rounded-md border border-ink bg-paper-raised px-2 py-1 text-sm"
      />
    ) : type === "date" || type === "month" ? (
      <input
        autoFocus={!isPresent}
        type={type}
        disabled={isPresent}
        value={isPresent ? "" : type === "month" ? toMonthInputValue(draft) : draft}
        onChange={(e) => setDraft(e.target.value)}
        className="w-full rounded-md border border-ink bg-paper-raised px-2 py-1 text-sm disabled:opacity-50"
      />
    ) : multiline ? (
      <textarea
        autoFocus
        rows={3}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className="w-full rounded-md border border-ink bg-paper-raised px-2 py-1.5 text-sm leading-relaxed"
      />
    ) : (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className="w-full rounded-md border border-ink bg-paper-raised px-2 py-1 text-sm"
      />
    );

    const buttons = (
      <>
        <button
          type="button"
          disabled={saving}
          onClick={commit}
          className="rounded-md bg-green px-2 py-1 text-xs font-semibold text-ink disabled:opacity-60"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft(value);
            setError(null);
            setEditing(false);
          }}
          className="rounded-md border border-line px-2 py-1 text-xs text-ink-soft"
        >
          Cancel
        </button>
      </>
    );

    return (
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium text-ink-soft">{label}</span>
        {multiline ? (
          <div className="flex flex-col gap-1.5">
            {field}
            <div className="flex justify-end gap-1.5">{buttons}</div>
          </div>
        ) : (
          <div className="flex gap-1.5">
            {field}
            {buttons}
          </div>
        )}
        {allowPresent && (type === "date" || type === "month") && (
          <label className="flex items-center gap-1.5 text-xs text-ink-soft">
            <input
              type="checkbox"
              checked={isPresent}
              onChange={(e) => setDraft(e.target.checked ? "present" : "")}
            />
            {presentLabel}
          </label>
        )}
        {error && (
          <span role="alert" className="text-xs text-rust">
            {error}
          </span>
        )}
      </div>
    );
  }

  const displayValue =
    allowPresent && value.trim().toLowerCase() === "present"
      ? "Present"
      : type === "date"
        ? formatDateDisplay(value)
        : type === "month"
          ? formatMonthDisplay(value)
          : value;

  return (
    <div className="group flex flex-col gap-0.5">
      <span className="text-xs font-medium text-ink-soft">{label}</span>
      <div className="flex items-start gap-1.5">
        <span className={`text-sm ${mono ? "font-mono" : ""} ${displayValue ? "" : "text-ink-soft italic"}`}>
          {displayValue || "Not provided"}
        </span>
        {editable && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Edit ${label}`}
            className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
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
