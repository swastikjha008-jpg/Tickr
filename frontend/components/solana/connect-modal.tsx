"use client";

import { useEffect, useRef } from "react";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { useWallet } from "@solana/wallet-adapter-react";
import { X } from "lucide-react";

interface ConnectModalProps {
  open: boolean;
  error: string | null;
  onClose: () => void;
}

/** Native <dialog>: focus trap, Escape to close and inert background come for free. */
export function ConnectModal({ open, error, onClose }: ConnectModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { wallets, select } = useWallet();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const detected = wallets.filter(
    (w) => w.readyState === WalletReadyState.Installed || w.readyState === WalletReadyState.Loadable,
  );

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="connect-title"
      className="m-auto w-[min(92vw,26rem)] rounded-3xl border-[3px] border-tickr-ink bg-tickr-deep p-0 text-white shadow-[8px_8px_0_0_#CCFF00] backdrop:bg-black/60"
    >
      {/* Body only mounts when open: wallet detection is client-only and must not affect hydration. */}
      {open && (
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="connect-title" className="font-display text-3xl uppercase leading-none text-tickr-lime">
            Connect wallet
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-white/80">
          Tickr runs on Solana Devnet with test SOL. Use a wallet set to Devnet and never one holding
          real funds. Tickr never asks for your seed phrase.
        </p>

        {detected.length > 0 ? (
          <ul className="mt-4 flex flex-col gap-2">
            {detected.map((w) => (
              <li key={w.adapter.name}>
                <button
                  type="button"
                  onClick={() => {
                    select(w.adapter.name);
                    onClose();
                  }}
                  className="flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-white/30 bg-white/10 px-4 text-left font-bold hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.adapter.icon} alt="" className="h-7 w-7 rounded-md" width={28} height={28} />
                  {w.adapter.name}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl border-2 border-dashed border-white/40 p-4 text-sm leading-relaxed text-white/90">
            No Solana wallet detected in this browser. Install a wallet such as{" "}
            <a className="font-bold text-tickr-lime underline" href="https://phantom.app" target="_blank" rel="noopener noreferrer">
              Phantom
            </a>{" "}
            or{" "}
            <a className="font-bold text-tickr-lime underline" href="https://solflare.com" target="_blank" rel="noopener noreferrer">
              Solflare
            </a>
            , switch it to Devnet, then reload this page.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm font-semibold text-orange-200">
            {error}
          </p>
        )}
      </div>
      )}
    </dialog>
  );
}
