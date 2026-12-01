"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Wallet, X } from "lucide-react";
import { TickrLogo } from "@/components/shared/tickr-logo";
import { useNetwork } from "@/hooks/use-network";
import { cn } from "@/lib/utils";

const WalletButton = dynamic(() => import("@/components/solana/wallet-button"), {
  loading: () => <span className="inline-block h-11 w-36" aria-hidden="true" />,
});

const LINKS = [
  { label: "Home", href: "/" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "The Chest", href: "/chest" },
] as const;

function NetworkPill({ className }: { className?: string }) {
  const { label, network, mode } = useNetwork();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white",
        className,
      )}
      title={mode === "demo" ? "Simulated game, no real funds" : `Solana ${network}`}
    >
      <span className="h-2 w-2 rounded-full bg-tickr-lime" aria-hidden="true" />
      {mode === "demo" ? `${label} · ${network}` : label}
    </span>
  );
}

function WalletSlot({ className }: { className?: string }) {
  const { mode } = useNetwork();
  if (mode === "solana") return <WalletButton className={className} />;
  return (
    <button
      type="button"
      disabled
      title="Wallet connection is available in Devnet mode"
      className={cn(
        "inline-flex min-h-11 cursor-not-allowed items-center justify-center gap-2 rounded-full border-2 border-dashed border-white/50 px-4 text-xs font-extrabold uppercase tracking-wide text-white/80 md:max-lg:hidden",
        className,
      )}
    >
      <Wallet className="h-4 w-4" aria-hidden="true" />
      Connect wallet
      <span className="sr-only"> (available in Devnet mode)</span>
    </button>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => href === pathname;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-tickr-blue/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:h-20">
        <TickrLogo />

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-1 lg:gap-3">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold uppercase tracking-wide transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80",
                    isActive(link.href) ? "text-tickr-lime" : "text-white",
                  )}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <NetworkPill className="hidden sm:inline-flex md:hidden lg:inline-flex" />
          <WalletSlot className="hidden md:inline-flex" />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-white/10 bg-tickr-deep md:hidden">
          <nav aria-label="Mobile" className="mx-auto max-w-[1440px] px-5 py-4 sm:px-8">
            <ul className="flex flex-col gap-1">
              {LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center rounded-xl px-3 text-base font-bold uppercase tracking-wide hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80",
                      isActive(link.href) ? "text-tickr-lime" : "text-white",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <NetworkPill />
              <WalletSlot className="flex-1" />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
