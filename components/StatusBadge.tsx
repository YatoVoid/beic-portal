import type { ApplicationStatus, DocumentStatus } from "@/lib/types";

export const APP_STATUS_STYLE: Record<ApplicationStatus, string> = {
  Applied: "bg-green/15 text-green-deep border-green/30",
  "In Process": "bg-rust/10 text-rust border-rust/30",
  "Not Started": "bg-ink/5 text-ink-soft border-line",
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${APP_STATUS_STYLE[status]}`}
    >
      {status}
    </span>
  );
}

const DOC_STATUS_STYLE: Record<DocumentStatus, string> = {
  uploaded: "bg-green/15 text-green-deep border-green/30",
  missing: "bg-rust/10 text-rust border-rust/30",
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${DOC_STATUS_STYLE[status]}`}
    >
      {status === "uploaded" ? "Uploaded" : "Missing"}
    </span>
  );
}
