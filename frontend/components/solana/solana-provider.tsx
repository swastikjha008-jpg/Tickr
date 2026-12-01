"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { WalletProvider, useWallet } from "@solana/wallet-adapter-react";
import { getGameService } from "@/lib/services/game-service";
import { ConnectContext } from "@/components/solana/connect-context";
import { ConnectModal } from "@/components/solana/connect-modal";

/** Hands the connected wallet to the on-chain game service. */
function WalletBridgeEffect() {
  const { publicKey, signTransaction } = useWallet();
  useEffect(() => {
    getGameService().setWallet?.(publicKey ? { publicKey, signTransaction } : null);
  }, [publicKey, signTransaction]);
  return null;
}

function Inner({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openConnect = useCallback(() => {
    setError(null);
    setOpen(true);
  }, []);
  const value = useMemo(() => ({ openConnect }), [openConnect]);

  return (
    <ConnectContext.Provider value={value}>
      <WalletBridgeEffect />
      {children}
      <ConnectModal open={open} error={error} onClose={() => setOpen(false)} />
    </ConnectContext.Provider>
  );
}

export default function SolanaProvider({ children }: { children: ReactNode }) {
  // Standard-compliant wallets (Phantom, Solflare, Backpack, ...) are auto-detected.
  const wallets = useMemo(() => [], []);
  return (
    <WalletProvider wallets={wallets} autoConnect>
      <Inner>{children}</Inner>
    </WalletProvider>
  );
}
