export function Avatar({ initials, size = "md" }: { initials: string; size?: "md" | "lg" }) {
  const dims = size === "lg" ? "h-16 w-16 text-xl" : "h-11 w-11 text-sm";
  return (
    <div
      className={`${dims} shrink-0 rounded-full bg-ink text-paper flex items-center justify-center font-display font-bold tracking-tight`}
    >
      {initials}
    </div>
  );
}
