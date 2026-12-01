import Link from "next/link";
import { cn } from "@/lib/utils";

export function StopwatchIcon({
  className,
  ticks = false,
}: {
  className?: string;
  ticks?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      <rect x="25" y="2.5" width="14" height="8" rx="2.5" fill="#CCFF00" stroke="#001A99" strokeWidth="3" />
      <rect x="29.5" y="9" width="5" height="6" fill="#CCFF00" stroke="#001A99" strokeWidth="3" />
      <rect x="46" y="11" width="9" height="6" rx="2" transform="rotate(45 50.5 14)" fill="#CCFF00" stroke="#001A99" strokeWidth="3" />
      <circle cx="32" cy="37" r="23" fill="#CCFF00" stroke="#001A99" strokeWidth="4" />
      <circle cx="32" cy="37" r="15.5" fill="#F8F9FA" stroke="#001A99" strokeWidth="2.5" />
      {ticks && (
        <g stroke="#001A99" strokeWidth="2" strokeLinecap="round">
          <path d="M32 23.5v2M32 48.5v2M18.5 37h2M43.5 37h2" />
        </g>
      )}
      <path d="M32 37V25.5M32 37l8.5 5" stroke="#001A99" strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle cx="32" cy="37" r="3" fill="#001A99" />
    </svg>
  );
}

interface TickrLogoProps {
  /** "light" = white wordmark for blue backgrounds, "dark" = ink wordmark for light backgrounds. */
  variant?: "light" | "dark";
  href?: string | null;
  className?: string;
}

export function TickrLogo({ variant = "light", href = "/", className }: TickrLogoProps) {
  const content = (
    <>
      <StopwatchIcon className="h-9 w-9 sm:h-10 sm:w-10" />
      <span
        className={cn(
          "-skew-x-6 font-brand text-3xl leading-none tracking-tight sm:text-[2rem]",
          variant === "light"
            ? "text-white [text-shadow:2px_2px_0_#001A99]"
            : "text-tickr-ink [text-shadow:2px_2px_0_#CCFF00]",
        )}
      >
        tickr.
      </span>
    </>
  );

  const classes = cn("inline-flex min-h-11 items-center gap-2", className);

  if (href === null) {
    return (
      <span className={classes} aria-label="tickr.">
        {content}
      </span>
    );
  }
  return (
    <Link
      href={href}
      aria-label="tickr. home"
      className={cn(
        classes,
        "rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80",
      )}
    >
      {content}
    </Link>
  );
}
