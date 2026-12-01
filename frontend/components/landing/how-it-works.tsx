import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { HandArrow } from "@/components/landing/hand-arrow";
import {
  CoinIntoChestIllustration,
  TimerIllustration,
  WinnerChestIllustration,
} from "@/components/landing/illustrations";

const STEPS = [
  {
    number: "01",
    title: "Deposit SOL",
    description: "Add test SOL to the shared chest.",
    Illustration: CoinIntoChestIllustration,
  },
  {
    number: "02",
    title: "Reset the clock",
    description: "Every valid deposit restarts the 24-hour countdown.",
    Illustration: TimerIllustration,
  },
  {
    number: "03",
    title: "Last one wins",
    description: "When the countdown expires, the final depositor wins the recorded pot.",
    Illustration: WinnerChestIllustration,
  },
] as const;

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="relative z-10 -mt-10 rounded-t-[2.5rem] bg-white text-tickr-ink sm:-mt-12 sm:rounded-t-[3.5rem]"
    >
      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-16">
        <h2
          id="how-it-works-heading"
          className="text-center font-display text-4xl uppercase leading-[0.95] text-tickr-blue [text-shadow:0.04em_0.04em_0_#CCFF00] sm:text-6xl"
        >
          Three steps. One chest.
        </h2>

        <ol className="mt-10 grid gap-6 md:grid-cols-3 lg:gap-14">
          {STEPS.map(({ number, title, description, Illustration }, i) => (
            <li key={number} className="relative flex flex-col items-center">
              <article className="w-full rounded-3xl border-[3px] border-tickr-ink bg-tickr-surface p-4 shadow-[6px_6px_0_0_#0038FF]">
                <div className="relative rounded-2xl bg-tickr-blue p-3">
                  <span className="absolute left-3 top-3 inline-flex h-9 min-w-9 items-center justify-center rounded-full border-2 border-tickr-ink bg-tickr-lime px-2 font-mono text-sm font-bold">
                    {number}
                  </span>
                  <div className="mx-auto h-36 w-full max-w-[14rem]">
                    <Illustration />
                  </div>
                </div>
                <h3 className="mt-4 font-display text-3xl uppercase leading-none tracking-wide">
                  {title}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-neutral-700">{description}</p>
              </article>

              {i < STEPS.length - 1 && (
                <>
                  <HandArrow
                    variant="curve-right"
                    className="absolute -right-[3.1rem] top-[28%] z-10 hidden h-12 w-14 text-tickr-blue lg:block"
                  />
                  <HandArrow
                    variant="curve-down"
                    className="mt-4 h-14 w-9 text-tickr-blue md:hidden"
                  />
                </>
              )}
            </li>
          ))}
        </ol>

        <div className="mt-12 flex justify-center">
          <Link
            href="/chest"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-tickr-lime px-7 py-3 text-sm font-extrabold uppercase tracking-wide text-tickr-ink shadow-[0_5px_0_0_#001A99] transition-all hover:-translate-y-0.5 hover:shadow-[0_7px_0_0_#001A99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-tickr-blue focus-visible:ring-offset-2"
          >
            Try the demo chest
            <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
