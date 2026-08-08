import type { Activity } from "@/lib/types";

const TYPE_STYLE: Record<Activity["type"], string> = {
  Extracurricular: "bg-ink/5 text-ink-soft border-line",
  Supercurricular: "bg-rust/10 text-rust border-rust/30",
  "Honors/Awards": "bg-green/15 text-green-deep border-green/30",
};

export function ActivityTable({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return <p className="text-sm text-ink-soft italic">No activities recorded yet.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {activities.map((a) => (
        <div key={a.id} className="rounded-lg border border-line bg-paper-raised p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${TYPE_STYLE[a.type]}`}
              >
                {a.type}
              </span>
              <h4 className="mt-1.5 font-display text-sm font-bold">{a.position}</h4>
              <p className="text-sm text-ink-soft">{a.organization}</p>
            </div>
            <div className="text-right text-xs text-ink-soft">
              <p className="font-mono">
                {a.from} to {a.to}
              </p>
              <p>{a.periodLabel}</p>
            </div>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{a.description}</p>
        </div>
      ))}
    </div>
  );
}
