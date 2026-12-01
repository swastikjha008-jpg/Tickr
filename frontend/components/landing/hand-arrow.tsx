import { cn } from "@/lib/utils";

type Variant = "curve-right" | "curve-down" | "loop";

const PATHS: Record<Variant, { viewBox: string; stroke: string; head: string }> = {
  "curve-right": {
    viewBox: "0 0 120 70",
    stroke: "M6 52C28 8 74 4 106 34",
    head: "M88 30l19 6-9 17",
  },
  "curve-down": {
    viewBox: "0 0 70 120",
    stroke: "M14 6C60 20 62 72 30 104",
    head: "M14 92l16 14 8-18",
  },
  loop: {
    viewBox: "0 0 120 70",
    stroke: "M6 40C20 8 52 8 58 30C64 52 34 56 40 34C48 8 86 12 108 38",
    head: "M90 40l19-1-6 18",
  },
};

/** Hand-drawn style decorative arrow. Purely decorative, hidden from assistive tech. */
export function HandArrow({
  variant = "curve-right",
  className,
}: {
  variant?: Variant;
  className?: string;
}) {
  const p = PATHS[variant];
  return (
    <svg
      viewBox={p.viewBox}
      aria-hidden="true"
      focusable="false"
      className={cn("pointer-events-none select-none", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={p.stroke} />
      <path d={p.head} />
    </svg>
  );
}
