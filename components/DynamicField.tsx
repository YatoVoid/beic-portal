"use client";

import type { FieldWidget } from "@/lib/student-fields-shared";

export function DynamicField({
  name,
  label,
  widget,
  options,
  mono = false,
  required = false,
  defaultValue = "",
}: {
  name: string;
  label: string;
  widget: FieldWidget;
  options?: string[];
  mono?: boolean;
  required?: boolean;
  defaultValue?: string;
}) {
  const inputClass = `w-full rounded-md border border-line bg-paper px-2.5 py-1.5 text-sm focus-visible:border-ink ${
    mono ? "font-mono" : ""
  }`;

  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-ink-soft">
        {label}
        {required && <span className="text-rust"> *</span>}
      </span>
      {widget === "select" && options ? (
        <select name={name} defaultValue={defaultValue || options[0]} className={inputClass} required={required}>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : widget === "textarea" ? (
        <textarea name={name} defaultValue={defaultValue} rows={3} className={`${inputClass} leading-relaxed`} required={required} />
      ) : (
        <input
          type={widget === "date" ? "date" : widget === "number" ? "number" : "text"}
          name={name}
          defaultValue={defaultValue}
          className={inputClass}
          required={required}
          step={widget === "number" ? "any" : undefined}
        />
      )}
    </label>
  );
}
