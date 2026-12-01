"use client";

import { createContext, useContext } from "react";

interface ConnectContextValue {
  /** Opens the wallet picker. A no-op when no wallet layer is mounted (demo mode). */
  openConnect: () => void;
}

export const ConnectContext = createContext<ConnectContextValue>({ openConnect: () => {} });

export function useConnectWallet() {
  return useContext(ConnectContext);
}
