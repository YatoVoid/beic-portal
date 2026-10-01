"use client";

import { useState, useTransition } from "react";

export function ConfirmDeleteButton({
  label = "Delete",
  confirmLabel = "Are you sure?",
  onDelete,
}: {
  label?: string;
  confirmLabel?: string;
  onDelete: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (confirming) {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <span className="whitespace-nowrap text-xs text-rust">{confirmLabel}</span>
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(async () => { await onDelete(); setConfirming(false); })}
          className="whitespace-nowrap rounded-md bg-rust px-2.5 py-1 text-xs font-semibold text-paper disabled:opacity-60"
        >
          {pending ? "Removing…" : "Yes, remove"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="whitespace-nowrap rounded-md border border-line px-2.5 py-1 text-xs text-ink-soft"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="whitespace-nowrap rounded-md border border-rust px-2.5 py-1 text-xs font-medium text-rust hover:bg-rust/10"
    >
      {label}
    </button>
  );
}
