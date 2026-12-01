"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { LogOut, Wallet } from "lucide-react";
import { useConnectWallet } from "@/components/solana/connect-context";
import { cn, shortAddress } from "@/lib/utils";

export default function WalletButton({ className }: { className?: string }) {
  const { publicKey, connecting, disconnect } = useWallet();
  const { openConnect } = useConnectWallet();

  if (publicKey) {
    return (
      <div className={cn("inline-flex items-center gap-1", className)}>
        <span
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white/10 px-4 font-mono text-xs font-bold text-white"
          title={publicKey.toBase58()}
        >
          <span className="h-2 w-2 rounded-full bg-tickr-lime" aria-hidden="true" />
          {shortAddress(publicKey.toBase58())}
        </span>
        <button
          type="button"
          onClick={() => void disconnect()}
          aria-label="Disconnect wallet"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={openConnect}
      disabled={connecting}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-tickr-lime px-4 text-xs font-extrabold uppercase tracking-wide text-tickr-ink shadow-[0_3px_0_0_#001A99] transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white disabled:opacity-60",
        className,
      )}
    >
      <Wallet className="h-4 w-4" aria-hidden="true" />
      {connecting ? "Connecting…" : "Connect wallet"}
    </button>
  );
}
