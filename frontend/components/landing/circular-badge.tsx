import { useId } from "react";
import { StopwatchIcon } from "@/components/shared/tickr-logo";
import { cn } from "@/lib/utils";

const TEXT = "EVERY SECOND COUNTS • EVERY SECOND COUNTS • ";

/** Rotating circular text badge. The rotation is disabled by the global reduced-motion rule. */
export function CircularBadge({ className }: { className?: string }) {
  const pathId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative h-28 w-28 rounded-full border-4 border-tickr-deep bg-tickr-lime shadow-[5px_5px_0_0_#001A99] lg:h-32 lg:w-32",
        className,
      )}
    >
      <svg viewBox="0 0 200 200" className="absolute inset-0 animate-spin-slow" focusable="false">
        <defs>
          <path id={pathId} d="M100 100m-72 0a72 72 0 1 1 144 0a72 72 0 1 1-144 0" />
        </defs>
        <text fill="#111111" fontSize="19" fontWeight="800" letterSpacing="1.5" style={{ fontFamily: "var(--font-sans), sans-serif" }}>
          <textPath href={`#${pathId}`} textLength="440" lengthAdjust="spacing">
            {TEXT}
          </textPath>
        </text>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <StopwatchIcon className="h-10 w-10 lg:h-12 lg:w-12" />
      </div>
    </div>
  );
}
