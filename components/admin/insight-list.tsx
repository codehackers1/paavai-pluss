import { cn } from "@/lib/utils";
import type { Insight, InsightTone } from "@/lib/analytics/insights";

const TONES: Record<InsightTone, { dot: string; text: string }> = {
  positive: { dot: "bg-[#b7c6c2]", text: "text-black" },
  neutral: { dot: "bg-[#ffe17c]", text: "text-black" },
  attention: { dot: "bg-[#ff5f57]", text: "text-black" },
};

/**
 * Rule-engine insights. These are computed deterministically from live
 * aggregates — never from an external model — so the numbers are always real
 * and reproducible.
 */
export function InsightList({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        Not enough activity yet — insights appear here automatically as events,
        polls and reactions accumulate.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {insights.map((insight) => {
        const tone = TONES[insight.tone];
        return (
          <li
            key={insight.id}
            className="flex gap-3 rounded-xl border-2 border-black bg-white px-4 py-3"
          >
            <span
              aria-hidden
              className={cn("mt-1.5 size-2 shrink-0 rounded-full", tone.dot)}
            />
            <div>
              <p className={cn("text-sm font-semibold", tone.text)}>
                {insight.title}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                {insight.body}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}