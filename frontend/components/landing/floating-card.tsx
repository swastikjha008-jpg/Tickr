"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface FloatingCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  className?: string;
  /** Seconds for one float cycle. */
  duration?: number;
  /** Starting tilt in degrees. */
  rotate?: number;
  /** Peak vertical travel in px. */
  travel?: number;
  /** Extra tilt wobble in degrees (0 disables). */
  wobble?: number;
  delay?: number;
}

export function FloatingCard({
  title,
  subtitle,
  children,
  className,
  duration = 5,
  rotate = 0,
  travel = 12,
  wobble = 0,
  delay = 0,
}: FloatingCardProps) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={cn(
        "w-[min(100%,15rem)] rounded-3xl border-2 border-white/40 bg-white/15 p-4 text-left shadow-[6px_6px_0_0_#001A99] backdrop-blur-sm",
        className,
      )}
      initial={{ rotate }}
      animate={
        reduce
          ? { rotate }
          : { y: [0, -travel, 0], rotate: [rotate, rotate + wobble, rotate] }
      }
      transition={
        reduce
          ? undefined
          : { duration, delay, repeat: Infinity, ease: "easeInOut" }
      }
    >
      <div className="mx-auto mb-2 h-24 w-32 sm:h-28 sm:w-36">{children}</div>
      <p className="font-display text-2xl uppercase leading-none tracking-wide text-tickr-lime">
        {title}
      </p>
      <p className="mt-1 text-sm font-semibold leading-snug text-white/90">{subtitle}</p>
    </motion.div>
  );
}
