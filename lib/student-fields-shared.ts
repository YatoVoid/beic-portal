export type FieldWidget = "text" | "date" | "month" | "number" | "select" | "textarea";

export interface StudentFieldDef {
  key: string;
  label: string;
  section: string;
  widget: FieldWidget;
  options?: string[];
  mono?: boolean;
}

export const STUDENT_FIELD_SECTIONS = ["Personal", "Family", "Academic", "Other"] as const;
