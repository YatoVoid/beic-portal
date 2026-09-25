"use client";

import { useState, useTransition } from "react";
import type { ExamRecord } from "@/lib/types";
import { EXAM_KINDS, type ExamKind } from "@/lib/common-app-validation";
import { EditableField } from "./EditableField";
import { DynamicField } from "./DynamicField";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { addExam, updateExamField, deleteExam } from "@/lib/server/actions";

const SCORE_LABEL: Record<ExamKind, string> = {
  SAT: "Score",
  IELTS: "Overall band",
  TOEFL: "Total",
  OTHER: "Score",
};

const SECTION_KEYS: Partial<Record<ExamKind, { key: string; label: string }[]>> = {
  IELTS: [
    { key: "listening", label: "Listening" },
    { key: "reading", label: "Reading" },
    { key: "writing", label: "Writing" },
    { key: "speaking", label: "Speaking" },
  ],
  TOEFL: [
    { key: "reading", label: "Reading" },
    { key: "listening", label: "Listening" },
    { key: "speaking", label: "Speaking" },
    { key: "writing", label: "Writing" },
  ],
};

function AddExamForm({ studentId }: { studentId: string }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ExamKind>("SAT");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-fit rounded-md border border-line px-3 py-1.5 text-sm font-medium hover:border-ink"
      >
        Add exam
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(async () => {
          const result = await addExam(studentId, formData);
          if (result.error) {
            setError(result.error);
            return;
          }
          setError(null);
          setKind("SAT");
          setOpen(false);
        });
      }}
      className="flex flex-col gap-3 rounded-lg border border-line bg-paper-raised p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-soft">Exam</span>
          <select
            name="kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as ExamKind)}
            className="w-full rounded-md border border-line bg-paper px-2.5 py-1.5 text-sm focus-visible:border-ink"
          >
            {EXAM_KINDS.map((k) => (
              <option key={k} value={k}>
                {k === "OTHER" ? "Other" : k}
              </option>
            ))}
          </select>
        </label>
        {kind === "OTHER" && <DynamicField name="label" label="Exam name" widget="text" required />}
        <DynamicField name="date" label="Date taken" widget="date" />
        <DynamicField name="score" label={SCORE_LABEL[kind]} widget="text" mono required />
        {SECTION_KEYS[kind]?.map((s) => (
          <DynamicField key={s.key} name={s.key} label={s.label} widget="text" mono required />
        ))}
        {kind === "IELTS" && <DynamicField name="trf" label="TRF number" widget="text" mono />}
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

export function ExamRecords({
  studentId,
  exams,
  editable,
}: {
  studentId: string;
  exams: ExamRecord[];
  editable: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      {exams.length === 0 && <p className="text-sm text-ink-soft italic">No exam records yet.</p>}

      {exams.map((exam) => {
        const save = (field: string) => (value: string) => updateExamField(studentId, exam.id, field, value);
        const detail = exam.detail ?? {};
        return (
          <div key={exam.id} className="flex flex-col gap-3 rounded-lg border border-line p-3">
            <div className="flex items-start justify-between gap-2">
              <span className="font-display text-sm font-bold">{exam.kind === "OTHER" ? exam.label : exam.kind}</span>
              {editable && (
                <ConfirmDeleteButton
                  label="Remove"
                  confirmLabel={`Remove ${exam.label}?`}
                  onDelete={() => deleteExam(studentId, exam.id)}
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {exam.kind === "OTHER" && (
                <EditableField label="Exam name" value={exam.label} editable={editable} onSave={save("label")} />
              )}
              <EditableField label="Date taken" value={exam.date} editable={editable} onSave={save("date")} type="date" />
              <EditableField label={SCORE_LABEL[exam.kind]} value={exam.score} editable={editable} onSave={save("score")} mono />
              {SECTION_KEYS[exam.kind]?.map((s) => (
                <EditableField
                  key={s.key}
                  label={s.label}
                  value={detail[s.key] === undefined ? "" : String(detail[s.key])}
                  editable={editable}
                  onSave={save(s.key)}
                  mono
                />
              ))}
              {exam.kind === "IELTS" && (
                <EditableField label="TRF number" value={String(detail.trf ?? "")} editable={editable} onSave={save("trf")} mono />
              )}
            </div>
          </div>
        );
      })}

      {editable && <AddExamForm studentId={studentId} />}
    </div>
  );
}
