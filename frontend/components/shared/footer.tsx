import { TickrLogo } from "@/components/shared/tickr-logo";
import { networkConfig } from "@/lib/config/networks";

const githubUrl = process.env.NEXT_PUBLIC_GITHUB_URL?.trim();

export function Footer() {
  return (
    <footer className="bg-tickr-deep text-white">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-10 sm:px-8 md:grid-cols-[auto_1fr] md:gap-16">
        <div className="flex flex-col gap-3">
          <TickrLogo />
          <p className="text-sm font-semibold text-white/80">Every second counts.</p>
          <p className="text-sm text-white/70">Built on Solana</p>
          {githubUrl ? (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-fit rounded text-sm font-bold text-tickr-lime underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
            >
              GitHub
            </a>
          ) : null}
        </div>

        <div className="grid gap-5 text-sm leading-relaxed text-white/80 sm:grid-cols-3">
          <section aria-labelledby="footer-demo">
            <h2 id="footer-demo" className="mb-1 text-xs font-extrabold uppercase tracking-widest text-tickr-lime">
              {networkConfig.mode === "demo" ? "Demo notice" : "Network notice"}
            </h2>
            <p>
              {networkConfig.mode === "demo"
                ? "Tickr is a Devnet demonstration. All amounts are simulated test SOL with no real value, and no funds are ever transferred."
                : "Tickr runs on Solana Devnet only. All SOL is test SOL with no real value. The program is unaudited; never connect a wallet that holds real funds."}
            </p>
          </section>
          <section aria-labelledby="footer-rules">
            <h2 id="footer-rules" className="mb-1 text-xs font-extrabold uppercase tracking-widest text-tickr-lime">
              Game rules
            </h2>
            <p>
              Every valid deposit resets a 24-hour countdown. When it reaches zero, the last
              depositor wins the recorded pot.
            </p>
          </section>
          <section aria-labelledby="footer-risk">
            <h2 id="footer-risk" className="mb-1 text-xs font-extrabold uppercase tracking-widest text-tickr-lime">
              Risk information
            </h2>
            <p>
              Last-depositor games are high risk: only one player wins each round. Never share seed
              phrases or private keys, and never deposit funds you cannot afford to lose.
            </p>
          </section>
        </div>
      </div>
    </footer>
  );
}
