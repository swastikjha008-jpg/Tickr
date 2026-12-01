"use client";

import { useId, useState, type FormEvent } from "react";
import { Check, CircleAlert, LoaderCircle, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/hooks/use-game-state";
import { formatSol, validateDepositInput } from "@/lib/utils";

interface DepositFormProps {
  isDemo: boolean;
  networkLabel: string;
  needsWallet: boolean;
  onConnect: () => void;
  disabled: boolean;
  isProcessing: boolean;
  onDeposit: (lamports: bigint) => Promise<ActionResult>;
}

type Feedback = { kind: "success" | "error"; message: string } | null;

export function DepositForm({
  isDemo,
  networkLabel,
  needsWallet,
  onConnect,
  disabled,
  isProcessing,
  onDeposit,
}: DepositFormProps) {
  const inputId = useId();
  const feedbackId = useId();
  const [value, setValue] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (disabled || isProcessing) return;
    if (needsWallet) {
      onConnect();
      return;
    }
    const parsed = validateDepositInput(value);
    if (!parsed.ok) {
      setFeedback({ kind: "error", message: parsed.message });
      return;
    }
    setFeedback(null);
    const result = await onDeposit(parsed.lamports);
    if (result.ok) {
      setFeedback({
        kind: "success",
        message: isDemo
          ? `Simulated deposit of ${formatSol(parsed.lamports)} SOL recorded. Clock reset to 24:00:00.`
          : `Deposit of ${formatSol(parsed.lamports)} SOL confirmed on ${networkLabel}. Clock reset to 24:00:00.`,
      });
      setValue("");
    } else {
      setFeedback({ kind: "error", message: result.message });
    }
  };

  const invalid = feedback?.kind === "error";

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <div>
        <label
          htmlFor={inputId}
          className="mb-1.5 flex items-baseline justify-between text-xs font-extrabold uppercase tracking-[0.2em] text-white/80"
        >
          <span>Amount</span>
          <span className="text-white/60">Test SOL</span>
        </label>
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={value}
          disabled={disabled || isProcessing}
          onChange={(e) => {
            setValue(e.target.value);
            if (feedback) setFeedback(null);
          }}
          aria-invalid={invalid}
          aria-describedby={feedback ? feedbackId : undefined}
          className="h-12 w-full rounded-full border-2 border-white/50 bg-white/10 px-5 font-mono text-lg font-bold tabular-nums text-white placeholder:text-white/40 focus:border-tickr-lime focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60 aria-[invalid=true]:border-orange-300"
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={disabled || isProcessing}>
        {isProcessing ? (
          <>
            <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
            {isDemo ? "Processing…" : "Confirm in your wallet…"}
          </>
        ) : needsWallet ? (
          <>
            <Wallet className="h-5 w-5" aria-hidden="true" />
            Connect wallet to deposit
          </>
        ) : isDemo ? (
          "Simulate Deposit"
        ) : (
          "Deposit"
        )}
      </Button>

      <div id={feedbackId} className="min-h-5 text-sm font-semibold" role={invalid ? "alert" : "status"}>
        {feedback?.kind === "success" && (
          <p className="flex items-start gap-2 text-tickr-lime">
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {feedback.message}
          </p>
        )}
        {feedback?.kind === "error" && (
          <p className="flex items-start gap-2 text-orange-200">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {feedback.message}
          </p>
        )}
      </div>
    </form>
  );
}
