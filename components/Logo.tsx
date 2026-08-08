export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 64" className={className} fill="none" aria-label="BEIC">
      {/* B: a rounded belly, then the spine drawn on top to square off its left edge */}
      <circle cx="34" cy="32" r="26" fill="currentColor" />
      <rect x="0" y="0" width="20" height="64" fill="currentColor" />

      {/* chevron */}
      <path d="M70 32 L104 4 L118 4 L88 32 L118 60 L104 60 Z" fill="var(--color-green)" />

      {/* I */}
      <rect x="146" y="0" width="16" height="64" fill="currentColor" />

      {/* C: full circle with a wedge cut facing left, masked with the page background */}
      <circle cx="216" cy="32" r="26" fill="currentColor" />
      <path d="M216 32 L196.1 15.3 L196.1 48.7 Z" fill="var(--color-paper-raised)" />
    </svg>
  );
}
