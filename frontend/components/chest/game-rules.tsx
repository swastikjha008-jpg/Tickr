"use client";

import { ChevronDown } from "lucide-react";
import { useNetwork } from "@/hooks/use-network";
import type { ActionResult } from "@/hooks/use-game-state";
import { Button } from "@/components/ui/button";

const summaryClass =
  "flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 text-sm font-extrabold uppercase tracking-widest focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 [&::-webkit-details-marker]:hidden";

export function GameRules() {
  const { mode } = useNetwork();
  const demo = mode === "demo";
  return (
    <details className="group rounded-2xl border border-white/25 bg-white/5">
      <summary className={summaryClass}>
        Game rules
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ul className="list-disc space-y-1.5 px-9 pb-4 text-sm leading-relaxed text-white/85">
        <li>Every deposit adds to one shared chest.</li>
        <li>Each valid deposit resets the countdown to 24 hours.</li>
        <li>If the countdown reaches zero, the last depositor wins the recorded pot.</li>
        {demo ? (
          <>
            <li>This is a Devnet demo: amounts are simulated test SOL and no funds ever move.</li>
            <li>In on-chain mode, the Solana program is the authoritative source of time and state.</li>
          </>
        ) : (
          <>
            <li>Deposits are Devnet test SOL. The program holds the pot; nobody can withdraw it early.</li>
            <li>The program clock decides expiry. Anyone can settle an expired round and the whole pot goes to the last depositor.</li>
            <li>Whoever lands last on-chain wins, so near-expiry deposits can be front-run.</li>
          </>
        )}
      </ul>
    </details>
  );
}

interface DemoToolsProps {
  disabled: boolean;
  onExpire: () => Promise<ActionResult>;
  onReset: () => Promise<ActionResult>;
}

export function DemoTools({ disabled, onExpire, onReset }: DemoToolsProps) {
  return (
    <details className="group rounded-2xl border border-dashed border-white/25">
      <summary className={summaryClass}>
        Demo tools
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="flex flex-wrap gap-3 px-4 pb-4">
        <Button variant="outline" size="sm" disabled={disabled} onClick={() => void onExpire()}>
          End round now
        </Button>
        <Button variant="outline" size="sm" disabled={disabled} onClick={() => void onReset()}>
          Reset demo data
        </Button>
      </div>
    </details>
  );
}
