"use client";

import { useState } from "react";
import type { FieldWidget } from "@/lib/student-fields-shared";
import { toMonthInputValue } from "@/lib/month";

function PickerField({
  type,
  name,
  defaultValue,
  required,
  allowPresent,
  presentLabel,
  inputClass,
}: {
  type: "date" | "month";
  name: string;
  defaultValue: string;
  required?: boolean;
  allowPresent?: boolean;
  presentLabel: string;
  inputClass: string;
}) {
  const [present, setPresent] = useState(allowPresent && defaultValue.trim().toLowerCase() === "present");
  const [value, setValue] = useState(type === "month" ? toMonthInputValue(defaultValue) : defaultValue);

  return (
    <div className="flex flex-col gap-1.5">
      <input
        type={type}
        name={present ? undefined : name}
        value={present ? "" : value}
        onChange={(e) => setValue(e.target.value)}
        disabled={present}
        required={required && !present}
        className={`${inputClass} disabled:opacity-50`}
      />
      {present && <input type="hidden" name={name} value="present" />}
      {allowPresent && (
        <label className="flex items-center gap-1.5 text-xs text-ink-soft">
          <input type="checkbox" checked={present} onChange={(e) => setPresent(e.target.checked)} />
          {presentLabel}
        </label>
      )}
    </div>
  );
}

export function DynamicField({
  name,
  label,
  widget,
  options,
  mono = false,
  required = false,
  defaultValue = "",
  allowPresent = false,
  presentLabel = "Currently ongoing",
}: {
  name: string;
  label: string;
  widget: FieldWidget;
  options?: string[];
  mono?: boolean;
  required?: boolean;
  defaultValue?: string;
  allowPresent?: boolean;
  presentLabel?: string;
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
      ) : widget === "month" || (widget === "date" && allowPresent) ? (
        <PickerField
          type={widget}
          name={name}
          defaultValue={defaultValue}
          required={required}
          allowPresent={allowPresent}
          presentLabel={presentLabel}
          inputClass={inputClass}
        />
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
