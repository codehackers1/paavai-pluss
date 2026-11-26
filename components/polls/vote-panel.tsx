"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import {
  PollResultsChart,
  type ChartDatum,
} from "@/components/charts/poll-results-chart";

interface Option {
  id: string;
  label: string;
  description: string | null;
}

interface Results {
  options: Array<{ id: string; label: string; count: number }>;
  totalBallots: number;
}

export function VotePanel({
  pollId,
  options,
  allowMultiple,
  maxSelections,
  hasVoted = false,
}: {
  pollId: string;
  options: Option[];
  allowMultiple: boolean;
  maxSelections: number;
  /** Server-computed: has this device already voted? */
  hasVoted?: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<Results | null>(null);

  const limit = allowMultiple ? Math.max(1, maxSelections) : 1;

  function toggle(optionId: string) {
    setError(null);
    setSelected((previous) => {
      if (!allowMultiple) return [optionId];
      if (previous.includes(optionId)) {
        return previous.filter((id) => id !== optionId);
      }
      if (previous.length >= limit) return previous;
      return [...previous, optionId];
    });
  }

  async function submit() {
    if (selected.length === 0) {
      setError("Select at least one option first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      // 0. Ensure this browser has an anonymous identity cookie.
      await fetch("/api/anon/session", { method: "GET", cache: "no-store" });

      // 1. Obtain a one-use credential scoped to this device + poll.
      const eligibilityResponse = await fetch(`/api/polls/${pollId}/eligibility`, {
        method: "POST",
      });
      const eligibilityBody = (await eligibilityResponse.json()) as {
        token?: string;
        error?: string;
      };
      if (!eligibilityResponse.ok || !eligibilityBody.token) {
        setError(
          eligibilityBody.error ??
            "This device cannot vote in this poll.",
        );
        setSubmitting(false);
        return;
      }

      // 2. Submit the ballot, consuming the credential.
      const voteResponse = await fetch(`/api/polls/${pollId}/vote`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          credentialToken: eligibilityBody.token,
          optionIds: selected,
        }),
      });
      const voteBody = (await voteResponse.json()) as { error?: string };
      if (!voteResponse.ok) {
        setError(voteBody.error ?? "Your ballot was not accepted.");
        setSubmitting(false);
        return;
      }

      setDone(true);

      // 3. Show results if the poll's visibility rules permit it.
      const resultsResponse = await fetch(`/api/polls/${pollId}/results`);
      if (resultsResponse.ok) {
        const resultsBody = (await resultsResponse.json()) as { results: Results };
        setResults(resultsBody.results);
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-6">
        <Alert tone="success" title="Ballot recorded">
          Your vote has been submitted and cannot be changed. Your individual
          choice is not shown anywhere in the platform.
        </Alert>
        {results ? (
          <div>
            <p className="type-meta mb-3 text-ink-muted">
              Aggregate results · {results.totalBallots}{" "}
              {results.totalBallots === 1 ? "ballot" : "ballots"}
            </p>
            <PollResultsChart
              data={results.options.map<ChartDatum>((option) => ({
                label: option.label,
                value: option.count,
              }))}
            />
          </div>
        ) : (
          <p className="text-sm text-ink-muted">
            Results will appear here once this poll makes them available.
          </p>
        )}
      </div>
    );
  }

  if (hasVoted) {
    return (
      <Alert tone="info" title="You already voted">
        This device has already submitted a ballot for this poll. One vote per
        device.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="type-meta mb-2 text-ink-muted">
          {allowMultiple
            ? `Choose up to ${limit} options`
            : "Choose one option"}
        </legend>
        {options.map((option) => {
          const checked = selected.includes(option.id);
          return (
            <label
              key={option.id}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 border-black px-4 py-3 transition-colors ${
                checked
                  ? "bg-[#ffe17c] neo-shadow-sm"
                  : "bg-white hover:bg-[#b7c6c2]/50"
              }`}
            >
              <input
                type={allowMultiple ? "checkbox" : "radio"}
                name="option"
                value={option.id}
                checked={checked}
                onChange={() => toggle(option.id)}
                className="mt-1 size-4 accent-[#171e19]"
              />
              <span>
                <span className="block text-sm font-extrabold">{option.label}</span>
                {option.description ? (
                  <span className="mt-0.5 block text-xs font-medium text-ink-muted">
                    {option.description}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </fieldset>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={submit} disabled={submitting} size="lg">
          {submitting ? "Submitting…" : "Submit ballot"}
        </Button>
        <p className="text-xs font-medium text-ink-muted">
          One vote per device. Your choice is stored separately from any
          identity — results are aggregate only.
        </p>
      </div>
    </div>
  );
}