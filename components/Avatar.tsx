export function Avatar({
  initials,
  src,
  size = "md",
}: {
  initials: string;
  src?: string | null;
  size?: "md" | "lg";
}) {
  const dims = size === "lg" ? "h-16 w-16 text-xl" : "h-11 w-11 text-sm";

  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={`${dims} shrink-0 rounded-full object-cover`} />;
  }

  return (
    <div
      className={`${dims} shrink-0 rounded-full bg-ink text-paper flex items-center justify-center font-display font-bold tracking-tight`}
    >
      {initials}
    </div>
  );
}
