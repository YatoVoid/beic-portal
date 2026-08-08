"use client";

import Link from "next/link";
import { useRole } from "./RoleContext";
import { Logo } from "./Logo";

export function SiteHeader({ backHref, backLabel }: { backHref?: string; backLabel?: string }) {
  const { role, setRole } = useRole();

  return (
    <header className="border-b border-line bg-paper-raised">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="text-ink">
            <Logo className="h-6 w-auto" />
          </Link>
          {backHref && (
            <Link
              href={backHref}
              className="hidden items-center gap-1 text-sm font-medium text-ink-soft hover:text-ink sm:flex"
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
                <path d="M12 4l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {backLabel ?? "Back"}
            </Link>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <span className="text-ink-soft">Viewing as</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as "teacher" | "student")}
            className="rounded-lg border border-line bg-paper-raised px-2.5 py-1.5 font-medium focus-visible:border-ink"
          >
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
          </select>
        </label>
      </div>
    </header>
  );
}
