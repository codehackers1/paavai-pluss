"use client";

import { useEffect, useState } from "react";
import {
  PollResultsChart,
  type ChartDatum,
} from "@/components/charts/poll-results-chart";

interface Results {
  options: Array<{ id: string; label: string; count: number }>;
  totalBallots: number;
}

/**
 * Live results panel. Polls the aggregate-results endpoint on an interval so
 * the breakdown updates in near-real-time. Visibility is enforced server-side
 * by the endpoint — this component only renders what the server allows.
 */
export function LiveResults({
  pollId,
  intervalMs = 8000,
}: {
  pollId: string;
  intervalMs?: number;
}) {
  const [results, setResults] = useState<Results | null>(null);
  const [visible, setVisible] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function poll() {
      try {
        const response = await fetch(`/api/polls/${pollId}/results`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const body = (await response.json()) as {
          visible: boolean;
          results?: Results;
        };
        if (cancelled) return;
        setVisible(body.visible);
        if (body.visible && body.results) setResults(body.results);
      } catch {
        // Keep the last known results on transient failures.
      }
    }
    void poll();
    const id = window.setInterval(() => void poll(), intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [pollId, intervalMs]);

  if (visible === false) {
    return (
      <p className="text-sm text-ink-muted">
        Live results are not public yet for this poll.
      </p>
    );
  }

  if (!results) {
    return (
      <p className="text-sm text-ink-muted" aria-live="polite">
        Loading live results…
      </p>
    );
  }

  return (
    <div>
      <p className="type-meta mb-3 text-ink-muted" aria-live="polite">
        Live · {results.totalBallots}{" "}
        {results.totalBallots === 1 ? "response" : "responses"} · updates every
        few seconds
      </p>
      <PollResultsChart
        data={results.options.map<ChartDatum>((option) => ({
          label: option.label,
          value: option.count,
        }))}
      />
    </div>
  );
}