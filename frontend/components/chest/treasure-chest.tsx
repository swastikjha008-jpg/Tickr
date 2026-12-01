"use client";

import { useEffect, useId } from "react";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import type { GameStatus } from "@/lib/types/game";

const DEEP = "#001A99";
const BLUE = "#0038FF";
const LIME = "#CCFF00";

interface TreasureChestProps {
  status: GameStatus | "loading";
  /** Increments after every successful simulated deposit. */
  depositNonce: number;
}

const LID_POSE = {
  closed: { rotate: 0, y: 0 },
  expired: { rotate: -5, y: -6 },
  settled: { rotate: -10, y: -88 },
} as const;

const originStyle = { transformBox: "fill-box", transformOrigin: "0% 100%" } as const;

function Star({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0-10L3-3 10 0 3 3 0 10-3 3-10 0-3-3Z"
      fill="#FFFFFF"
    />
  );
}

export function TreasureChest({ status, depositNonce }: TreasureChestProps) {
  const clipId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const reduce = useReducedMotion();
  const kick = useAnimationControls();
  const coin = useAnimationControls();

  useEffect(() => {
    if (depositNonce === 0 || reduce) return;
    void kick.start({
      rotate: [0, -9, 0],
      y: [0, -16, 0],
      transition: { duration: 0.7, ease: "easeInOut" },
    });
    void coin.start({
      y: [-90, 36],
      opacity: [0, 1, 1, 0],
      transition: { duration: 0.85, ease: "easeIn", times: [0, 0.15, 0.8, 1] },
    });
  }, [depositNonce, reduce, kick, coin]);

  const pose =
    status === "settled" ? LID_POSE.settled : status === "expired" ? LID_POSE.expired : LID_POSE.closed;
  const showTreasure = status === "settled" || status === "expired";

  return (
    <motion.div
      className="mx-auto w-[clamp(180px,28vh,340px)] max-sm:w-[min(250px,62vw)]"
      animate={reduce ? undefined : { y: [0, -8, 0] }}
      transition={reduce ? undefined : { duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
    >
      <svg
        viewBox="0 0 400 380"
        role="img"
        aria-label={
          status === "settled"
            ? "An open treasure chest full of coins"
            : "A lime treasure chest with a blue lock"
        }
        className="h-auto w-full overflow-visible"
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M72 172V122Q72 70 200 70Q328 70 328 122V172Z" />
          </clipPath>
        </defs>

        {/* ground shadow + offset shadow */}
        <ellipse cx="200" cy="344" rx="150" ry="14" fill={DEEP} opacity=".55" />
        <rect x="86" y="184" width="256" height="150" rx="14" fill={DEEP} />

        {/* settled glow rays */}
        {status === "settled" && (
          <g stroke={LIME} strokeWidth="6" strokeLinecap="round" opacity=".9">
            <path d="M200 20v28M120 40l14 22M280 40l-14 22M70 84l24 10M330 84l-24 10" />
          </g>
        )}

        {/* body */}
        <g stroke={DEEP} strokeWidth="6" strokeLinejoin="round">
          <rect x="72" y="172" width="256" height="150" rx="14" fill={LIME} />
          <rect x="110" y="172" width="28" height="150" fill={BLUE} />
          <rect x="262" y="172" width="28" height="150" fill={BLUE} />
          <path d="M72 252H328" strokeWidth="4" fill="none" opacity=".35" />
        </g>

        {/* body rim, shown once the lid has lifted */}
        {showTreasure && <rect x="64" y="160" width="272" height="24" rx="9" fill={BLUE} stroke={DEEP} strokeWidth="6" />}
        {/* coins: hidden behind the lid until it lifts, then piled above the rim */}
        <g stroke={DEEP} strokeWidth="5" transform={showTreasure ? "translate(0 -12)" : undefined}>
          {[
            [128, 166, 18],
            [172, 156, 20],
            [220, 158, 20],
            [268, 168, 18],
          ].map(([cx, cy, r]) => (
            <g key={cx}>
              <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" />
              <circle cx={cx} cy={cy} r={r * 0.42} fill={BLUE} stroke="none" />
            </g>
          ))}
        </g>

        {/* falling deposit coin */}
        <motion.g initial={{ opacity: 0, y: -90 }} animate={coin}>
          <circle cx="200" cy="120" r="22" fill="#FFFFFF" stroke={DEEP} strokeWidth="6" />
          <circle cx="200" cy="120" r="9" fill={BLUE} />
        </motion.g>

        {/* lid (status pose wraps the deposit kick) */}
        <motion.g
          style={originStyle}
          initial={false}
          animate={reduce ? { ...pose, transition: { duration: 0 } } : pose}
          transition={{ type: "spring", stiffness: 120, damping: 14 }}
        >
          <motion.g style={originStyle} animate={kick} initial={{ rotate: 0, y: 0 }}>
            <g stroke={DEEP} strokeWidth="6" strokeLinejoin="round">
              <path d="M72 172V122Q72 70 200 70Q328 70 328 122V172Z" fill={LIME} />
              <g clipPath={`url(#${clipId})`} stroke="none">
                <rect x="110" y="60" width="28" height="112" fill={BLUE} />
                <rect x="262" y="60" width="28" height="112" fill={BLUE} />
              </g>
              <path d="M72 172V122Q72 70 200 70Q328 70 328 122V172Z" fill="none" />
              <rect x="64" y="160" width="272" height="24" rx="9" fill={BLUE} />
            </g>
            <path d="M98 112Q120 86 170 82" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" fill="none" opacity=".85" />
          </motion.g>
        </motion.g>

        {/* lock (stays on the body) */}
        {status !== "settled" && (
          <g>
            <rect x="176" y="164" width="48" height="52" rx="11" fill="#FFFFFF" stroke={DEEP} strokeWidth="6" />
            <circle cx="200" cy="184" r="7" fill={DEEP} />
            <rect x="197" y="184" width="6" height="18" rx="2" fill={DEEP} />
          </g>
        )}

        <Star x={52} y={92} s={1.1} />
        <Star x={352} y={126} s={1} />
        <Star x={326} y={46} s={0.7} />
      </svg>
    </motion.div>
  );
}
