"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { IconCheck } from "@/components/ui/icons";

export interface InterestMeterState {
  direction: "INTERESTED" | "NOT_INTERESTED" | null;
  interested: number;
  notInterested: number;
}

/**
 * Anonymous interest meter. Two buttons — Interested / Not Interested — plus a
 * live percent meter of reactions. No account: the visitor is tracked only by
 * the `paavai_anon` cookie, minted on first interaction.
 */
export function InterestMeter({
  eventId,
  initial,
  disabled,
}: {
  eventId: string;
  initial: InterestMeterState;
  disabled?: boolean;
}) {
  const [state, setState] = useState<InterestMeterState>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const total = state.interested + state.notInterested;
  const pct = total > 0 ? Math.round((state.interested / total) * 100) : 0;

  async function react(direction: "INTERESTED" | "NOT_INTERESTED") {
    if (disabled) return;
    setPending(true);
    setError(null);
    try {
      // Make sure this browser has an anonymous identity before acting.
      await fetch("/api/anon/session", { method: "GET", cache: "no-store" });
      const response = await fetch(`/api/events/${eventId}/interest`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ direction }),
      });
      const body = (await response.json()) as {
        direction?: "INTERESTED" | "NOT_INTERESTED" | null;
        interested?: number;
        notInterested?: number;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(body.error ?? "Could not update your reaction.");
      }
      setState({
        direction: body.direction ?? null,
        interested: body.interested ?? 0,
        notInterested: body.notInterested ?? 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  const buttonClass = (active: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-lg border-2 border-black px-3.5 py-2 text-xs font-extrabold uppercase tracking-[0.08em] transition-transform disabled:opacity-50",
      active
        ? "bg-[#171e19] text-[#ffe17c]"
        : "bg-white text-black hover:bg-[#ffe17c]",
    );

  return (
    <div className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow-sm">
      <p className="type-eyebrow">Interest meter</p>
      <p className="mt-2 text-sm font-medium text-ink-soft">
        Anonymous reactions from student devices. Your choice is private — only
        the totals are shown.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => react("INTERESTED")}
          disabled={disabled || pending}
          className={buttonClass(state.direction === "INTERESTED")}
        >
          {state.direction === "INTERESTED" ? <IconCheck className="size-4" /> : null}
          Interested
        </button>
        <button
          type="button"
          onClick={() => react("NOT_INTERESTED")}
          disabled={disabled || pending}
          className={buttonClass(state.direction === "NOT_INTERESTED")}
        >
          Not interested
        </button>
      </div>

      {error ? <p className="mt-3 text-xs font-bold text-[#b91c1c]">{error}</p> : null}

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-3 text-xs">
          <span className="font-extrabold text-ink">{pct}% interested</span>
          <span className="text-ink-muted tabular-nums">
            {total} device{total === 1 ? "" : "s"} reacted
          </span>
        </div>
        <div
          className="mt-2 h-4 w-full overflow-hidden rounded-full border-2 border-black bg-[#b7c6c2]"
          role="img"
          aria-label={`${pct}% interested out of ${total} reactions`}
        >
          <div
            className="h-full rounded-full bg-[#171e19] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 flex justify-between text-[0.8125rem] font-medium text-ink-muted">
          <span>{state.interested} interested</span>
          <span>{state.notInterested} not interested</span>
        </p>
      </div>

      {disabled ? (
        <p className="mt-3 text-xs font-medium text-ink-muted">
          This event is not accepting interest reactions right now.
        </p>
      ) : null}
    </div>
  );
}
