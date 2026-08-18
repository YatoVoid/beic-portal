// Activity dates were historically stored as "MM/YYYY"; the native <input type="month">
// picker reads/writes "YYYY-MM". Both are accepted on read so old rows keep working.
export function toMonthInputValue(raw: string): string {
  if (/^\d{4}-\d{2}$/.test(raw)) return raw;
  const legacy = raw.match(/^(\d{2})\/(\d{4})$/);
  if (legacy) return `${legacy[2]}-${legacy[1]}`;
  return "";
}

export function formatMonthDisplay(raw: string): string {
  const value = toMonthInputValue(raw);
  if (!value) return raw;
  const parsed = new Date(`${value}-01T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString("en-US", { year: "numeric", month: "long" });
}
