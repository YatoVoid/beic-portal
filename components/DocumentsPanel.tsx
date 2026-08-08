"use client";

import { useRef, useState } from "react";
import type { StudentDocument } from "@/lib/types";
import { useRole } from "./RoleContext";
import { DocumentStatusBadge } from "./StatusBadge";

export function DocumentsPanel({ documents }: { documents: StudentDocument[] }) {
  const { role } = useRole();
  const [rows, setRows] = useState(documents);
  const [note, setNote] = useState<string | null>(null);

  const handleUpload = (id: string, file: File) => {
    setRows((prev) =>
      prev.map((d) =>
        d.id === id
          ? { ...d, status: "uploaded", fileName: file.name, uploadedAt: new Date().toISOString().slice(0, 10) }
          : d
      )
    );
  };

  const handleDownload = (fileName?: string) => {
    setNote(`${fileName ?? "This file"} would download here once storage is connected.`);
    window.setTimeout(() => setNote(null), 3000);
  };

  return (
    <div>
      {note && (
        <p className="mb-3 rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink-soft">{note}</p>
      )}
      <div className="flex flex-col gap-3">
        {rows.map((d) => (
          <DocumentRow key={d.id} doc={d} canDownload={role === "teacher"} onUpload={handleUpload} onDownload={handleDownload} />
        ))}
      </div>
    </div>
  );
}

function DocumentRow({
  doc,
  canDownload,
  onUpload,
  onDownload,
}: {
  doc: StudentDocument;
  canDownload: boolean;
  onUpload: (id: string, file: File) => void;
  onDownload: (fileName?: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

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
      </div>

      <div className="flex items-center gap-2">
        <DocumentStatusBadge status={doc.status} />

        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(doc.id, file);
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:border-ink"
        >
          Upload
        </button>

        {canDownload && (
          <button
            type="button"
            disabled={doc.status !== "uploaded"}
            onClick={() => onDownload(doc.fileName)}
            className="rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Download
          </button>
        )}
      </div>
    </div>
  );
}
