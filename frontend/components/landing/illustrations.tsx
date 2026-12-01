import { useId } from "react";
import { cn } from "@/lib/utils";

const DEEP = "#001A99";
const BLUE = "#0038FF";
const LIME = "#CCFF00";

function Coin({ cx, cy, r = 12 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" stroke={DEEP} strokeWidth="4" />
      <circle cx={cx} cy={cy} r={r * 0.45} fill={BLUE} />
    </g>
  );
}

/** Playful neo-brutalist chest in a 200x160 box. */
export function ChestGlyph({ open = false, className }: { open?: boolean; className?: string }) {
  const clipId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="0 0 200 160" aria-hidden="true" focusable="false" className={cn("h-full w-full", className)}>
      <ellipse cx="100" cy="150" rx="66" ry="6" fill={DEEP} opacity=".35" />
      <g stroke={DEEP} strokeWidth="4" strokeLinejoin="round">
        {open && (
          <>
            <path d="M52 88L60 34Q100 20 140 34L148 88Z" fill={BLUE} />
            <path d="M62 46Q100 34 138 46" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".6" />
          </>
        )}
        <rect x="40" y="86" width="120" height="60" rx="8" fill={LIME} />
        <rect x="62" y="86" width="14" height="60" fill={BLUE} />
        <rect x="124" y="86" width="14" height="60" fill={BLUE} />
        {open ? (
          <>
            <Coin cx={72} cy={84} r={11} />
            <Coin cx={100} cy={76} r={13} />
            <Coin cx={128} cy={84} r={11} />
            <rect x="40" y="84" width="120" height="14" rx="6" fill={BLUE} />
          </>
        ) : (
          <>
            <defs>
              <clipPath id={clipId}>
                <path d="M40 88V66Q40 34 100 34Q160 34 160 66V88Z" />
              </clipPath>
            </defs>
            <path d="M40 88V66Q40 34 100 34Q160 34 160 66V88Z" fill={LIME} />
            <g clipPath={`url(#${clipId})`} stroke="none">
              <rect x="62" y="30" width="14" height="60" fill={BLUE} />
              <rect x="124" y="30" width="14" height="60" fill={BLUE} />
            </g>
            <path d="M40 88V66Q40 34 100 34Q160 34 160 66V88Z" fill="none" />
            <rect x="36" y="82" width="128" height="14" rx="6" fill={BLUE} />
          </>
        )}
        {!open && <rect x="88" y="82" width="24" height="26" rx="6" fill="#FFFFFF" />}
      </g>
      {!open && (
        <>
          <circle cx="100" cy="92" r="3.5" fill={DEEP} />
          <rect x="98.5" y="92" width="3" height="9" rx="1" fill={DEEP} />
        </>
      )}
    </svg>
  );
}

/** Blue coin dropping into a lime chest. */
export function CoinIntoChestIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" aria-hidden="true" focusable="false" className={cn("h-full w-full", className)}>
      <g stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity=".7">
        <path d="M70 20l-9-6M130 20l9-6M100 2v7" />
      </g>
      <g stroke={DEEP} strokeWidth="4">
        <circle cx="100" cy="28" r="15" fill={BLUE} />
        <circle cx="100" cy="28" r="15" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="3 6" />
      </g>
      <circle cx="100" cy="28" r="5" fill="#FFFFFF" />
      <g transform="translate(0 14)">
        <ChestGlyph open />
      </g>
    </svg>
  );
}

/** Digital timer reading 24:00:00. */
export function TimerIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" aria-hidden="true" focusable="false" className={cn("h-full w-full", className)}>
      <rect x="26" y="40" width="156" height="84" rx="16" fill={DEEP} />
      <g stroke={DEEP} strokeWidth="4">
        <rect x="18" y="32" width="156" height="84" rx="16" fill={LIME} />
        <rect x="30" y="46" width="132" height="56" rx="10" fill="#111111" />
        <rect x="64" y="20" width="14" height="12" rx="3" fill={LIME} />
        <rect x="116" y="20" width="14" height="12" rx="3" fill={LIME} />
      </g>
      <text
        x="96"
        y="85"
        textAnchor="middle"
        fontSize="26" textLength="116" lengthAdjust="spacingAndGlyphs"
        fontWeight="700"
        fill={LIME}
        style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fontVariantNumeric: "tabular-nums" }}
      >
        24:00:00
      </text>
      <g fill={DEEP}>
        <circle cx="44" cy="109" r="3" />
        <circle cx="56" cy="109" r="3" />
        <circle cx="68" cy="109" r="3" />
      </g>
      <g stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity=".7">
        <path d="M178 22l8-8M186 40h10M12 20l-8-8" />
      </g>
    </svg>
  );
}

/** Open chest with a winner star. */
export function WinnerChestIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" aria-hidden="true" focusable="false" className={cn("h-full w-full", className)}>
      <g stroke={LIME} strokeWidth="3" strokeLinecap="round" opacity=".85">
        <path d="M100 6v12M62 14l6 10M138 14l-6 10M34 36l10 6M166 36l-10 6" />
      </g>

      <g transform="translate(0 14)">
        <ChestGlyph open />
      </g>
      <g transform="translate(100 30) scale(.62) translate(-100 -41)">
      <path
          d="M100 22l7.6 15.4 17 2.5-12.3 12 2.9 17L100 61l-15.2 8 2.9-17-12.3-12 17-2.5z"
          fill={LIME}
          stroke={DEEP}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </g>

    </svg>
  );
}
