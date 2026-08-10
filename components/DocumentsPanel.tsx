"use client";

import { useRef, useState, useTransition } from "react";
import type { StudentDocument } from "@/lib/types";
import type { StudentFieldDef } from "@/lib/student-fields-shared";
import { useSession } from "./SessionContext";
import { DocumentStatusBadge } from "./StatusBadge";
import { AddDocumentForm } from "./AddDocumentForm";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { uploadStudentDocument, deleteStudentDocument, removeDocumentRequirement } from "@/lib/server/actions";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/constants";

export function DocumentsPanel({
  studentId,
  documents,
  fields,
}: {
  studentId: string;
  documents: StudentDocument[];
  fields: StudentFieldDef[];
}) {
  const { role } = useSession();
  const isTeacher = role === "teacher";

  return (
    <div className="flex flex-col gap-3">
      {documents.map((d) => (
        <DocumentRow key={d.id} studentId={studentId} doc={d} canDelete={isTeacher} />
      ))}
      {isTeacher && <AddDocumentForm studentId={studentId} fields={fields} />}
    </div>
  );
}

function DocumentRow({
  studentId,
  doc,
  canDelete,
}: {
  studentId: string;
  doc: StudentDocument;
  canDelete: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    setError(null);
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(`File is larger than ${MAX_UPLOAD_LABEL}.`);
      return;
    }
    const formData = new FormData();
    formData.set("studentId", studentId);
    formData.set("documentId", doc.id);
    formData.set("file", file);
    startTransition(async () => {
      try {
        await uploadStudentDocument(formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      }
    });
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete ${doc.fileName ?? "this file"}? The student will need to reupload it.`)) return;
    startTransition(async () => {
      try {
        await deleteStudentDocument(studentId, doc.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Delete failed.");
      }
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line bg-paper-raised p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h4 className="text-sm font-semibold">{doc.name}</h4>
        {doc.status === "uploaded" ? (
          <p className="font-mono text-xs text-ink-soft">
            {doc.fileName} · {doc.uploadedAt}
          </p>
        ) : (
          <p className="text-xs text-rust">Not uploaded yet</p>
        )}
        {error && <p className="mt-1 text-xs text-rust">{error}</p>}
      </div>

      <div className="flex items-center gap-2">
        <DocumentStatusBadge status={doc.status} />

        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
        <button
          type="button"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
          className="rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:border-ink disabled:opacity-50"
        >
          {pending ? "Working…" : "Upload"}
        </button>

        <a
          href={doc.status === "uploaded" ? `/api/documents/${doc.id}` : undefined}
          aria-disabled={doc.status !== "uploaded"}
          className="rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:border-ink aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
        >
          Download
        </a>

        {canDelete && (
          <button
            type="button"
            disabled={pending || doc.status !== "uploaded"}
            onClick={handleDelete}
            className="rounded-md border border-rust px-2.5 py-1 text-xs font-medium text-rust hover:bg-rust/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Delete
          </button>
        )}

        {canDelete && (
          <ConfirmDeleteButton
            label="Remove"
            confirmLabel="Remove this requirement?"
            onDelete={() => removeDocumentRequirement(studentId, doc.id)}
          />
        )}
      </div>
    </div>
  );
}
