"use client";

import { motion, useReducedMotion } from "motion/react";
import { formatSol } from "@/lib/utils";

interface JackpotProps {
  lamports: bigint | null;
  isDemo: boolean;
  networkLabel: string;
  settled?: boolean;
}

export function Jackpot({ lamports, isDemo, networkLabel, settled = false }: JackpotProps) {
  const reduce = useReducedMotion();
  const amount = lamports === null ? "--.--" : formatSol(lamports);
  return (
    <section aria-label={settled ? "Final prize" : "Current jackpot"} className="text-center">
      <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-white/80">
        {settled ? "Final pot" : "Current jackpot"}
      </p>
      <p className="mt-1 flex min-h-[1em] items-baseline justify-center gap-2 font-display uppercase leading-none text-tickr-lime text-[clamp(2.75rem,8vh,4.5rem)] [text-shadow:0.04em_0.04em_0_#001A99]">
        <motion.span
          key={amount}
          className="tabular-nums"
          initial={reduce ? false : { scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 18 }}
        >
          {amount}
        </motion.span>
        <span className="text-[0.5em] text-white">SOL</span>
      </p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-white/70">
        {isDemo ? "Simulated amount · demo data" : `${networkLabel} test SOL · held by the program`}
      </p>
    </section>
  );
}
