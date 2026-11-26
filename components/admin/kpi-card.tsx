import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  hint,
  trend,
  trendTone = "up",
  emphasis = false,
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  /** 30-day vs previous-30-day comparison, e.g. "+32% vs previous 30 days". */
  trend?: string | null;
  trendTone?: "up" | "down" | "flat";
  emphasis?: boolean;
  className?: string;
}) {
  const toneClass =
    trendTone === "up"
      ? "text-moss"
      : trendTone === "down"
        ? "text-[#b91c1c]"
        : "text-ink-muted";

  return (
    <div
      className={cn(
        "rounded-2xl border-2 border-black bg-white px-5 py-4 neo-shadow-sm",
        emphasis && "bg-[#ffe17c]",
        className,
      )}
    >
      <p className="type-eyebrow">{label}</p>
      <p
        className={cn(
          "mt-2 font-display text-3xl font-extrabold tracking-tight tabular-nums text-black",
        )}
      >
        {value}
      </p>
      {trend ? (
        <p
          className={cn(
            "mt-1 inline-flex items-center gap-1 text-xs font-medium tabular-nums",
            toneClass,
          )}
        >
          {trend}
        </p>
      ) : null}
      {hint ? (
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}