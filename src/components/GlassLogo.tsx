export function GlassLogo({ size = 17 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1.5" y="1.5" width="6.5" height="6.5" rx="1.9" fill="currentColor" />
      <rect x="10" y="1.5" width="6.5" height="6.5" rx="1.9" fill="currentColor" />
      <rect x="1.5" y="10" width="6.5" height="6.5" rx="1.9" fill="currentColor" />
      <rect
        x="10"
        y="10"
        width="6.5"
        height="6.5"
        rx="1.9"
        fill="currentColor"
        opacity="0.35"
      />
    </svg>
  );
}
