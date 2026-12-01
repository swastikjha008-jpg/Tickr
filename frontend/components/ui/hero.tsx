/**
 * Tickr hero.
 *
 * Adapted from the supplied open-source hero component (electric-blue grid,
 * oversized three-line headline with layered shadows, floating glass cards,
 * hand-drawn arrows, rotating badge, rounded white section below).
 * Keep the upstream license / attribution notice here if the source requires one.
 */
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CircularBadge } from "@/components/landing/circular-badge";
import { FloatingCard } from "@/components/landing/floating-card";
import { HandArrow } from "@/components/landing/hand-arrow";
import { ChestGlyph } from "@/components/landing/illustrations";
import { StopwatchIcon } from "@/components/shared/tickr-logo";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-grid" aria-labelledby="hero-heading">
      <div className="relative mx-auto flex max-w-[1440px] flex-col items-center px-5 pb-24 pt-8 text-center sm:px-8 sm:pb-28 lg:pb-32 lg:pt-10">
        <p className="rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white">
          One chest. One clock. One winner.
        </p>

        <h1
          id="hero-heading"
          className="text-layered mt-5 font-display uppercase leading-[0.9] text-white text-[clamp(3.5rem,min(22vw,17vh),150px)] lg:mt-4"
        >
          <span className="block text-tickr-lime">Every</span>
          <span className="block">Second</span>
          <span className="block">Counts.</span>
        </h1>

        <p className="mt-6 max-w-xl text-base font-medium leading-relaxed text-white/90 sm:text-lg">
          One shared chest, a rolling 24-hour countdown and a single final winner. Experience the
          game on Solana Devnet.
        </p>

        <Button asChild size="lg" className="group mt-7">
          <Link href="/chest">
            Explore the Chest
            <ArrowUpRight
              className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:rotate-12"
              aria-hidden="true"
            />
          </Link>
        </Button>

        {/* Decorative cards: in normal flow on small screens, absolutely positioned from lg up. */}
        <div className="mt-10 flex w-full flex-wrap items-start justify-center gap-5 lg:mt-0 lg:contents">
          <FloatingCard
            title="One chest"
            subtitle="A shared SOL jackpot"
            rotate={-4}
            wobble={3}
            travel={12}
            duration={5}
            className="lg:absolute lg:left-[3%] lg:top-[22%] xl:left-[6%]"
          >
            <ChestGlyph />
          </FloatingCard>
          <FloatingCard
            title="24 hours"
            subtitle="Every deposit resets the clock"
            rotate={3}
            travel={10}
            duration={7}
            delay={0.8}
            className="lg:absolute lg:right-[3%] lg:top-[12%] xl:right-[6%]"
          >
            <StopwatchIcon className="h-full w-full" ticks />
          </FloatingCard>
          <CircularBadge className="hidden md:block lg:absolute lg:bottom-[9%] lg:right-[9%] xl:right-[12%]" />
        </div>

        <HandArrow
          variant="curve-right"
          className="absolute left-[18%] top-[56%] hidden h-14 w-20 -rotate-12 text-tickr-lime xl:block"
        />
        <HandArrow
          variant="loop"
          className="absolute right-[24%] top-[40%] hidden h-12 w-20 -scale-x-100 rotate-6 text-white/80 xl:block"
        />
      </div>
    </section>
  );
}
