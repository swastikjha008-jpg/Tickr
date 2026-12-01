"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { networkConfig } from "@/lib/config/networks";

// The wallet layer is only loaded in on-chain mode, so the demo bundle stays lean.
const SolanaProvider = dynamic(() => import("@/components/solana/solana-provider"));

export function Providers({ children }: { children: ReactNode }) {
  if (networkConfig.mode !== "solana") return <>{children}</>;
  return <SolanaProvider>{children}</SolanaProvider>;
}
