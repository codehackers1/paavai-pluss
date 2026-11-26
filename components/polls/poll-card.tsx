import Link from "next/link";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatInAppZone } from "@/lib/dates";
import { IconArrowRight } from "@/components/ui/icons";
import type { PollStatus } from "@prisma/client";

export function PollCard({
  slug,
  title,
  description,
  optionCount,
  effectiveStatus,
  closesAt,
  hasVoted,
  ballotCount,
}: {
  slug: string;
  title: string;
  description: string;
  optionCount: number;
  effectiveStatus: PollStatus;
  closesAt: Date;
  hasVoted: boolean;
  /** Live aggregate response count; shown only when results are publicly visible. */
  ballotCount?: number | null;
}) {
  return (
    <article className="group h-full">
      <Link
        href={`/polls/${slug}`}
        className="flex h-full flex-col rounded-2xl border-2 border-black bg-white p-5 transition-transform duration-200 hover:-translate-y-1 neo-shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={effectiveStatus === "OPEN" ? "success" : "neutral"}>
            {effectiveStatus === "OPEN" ? "Open" : effectiveStatus.toLowerCase()}
          </StatusBadge>
          {hasVoted ? <StatusBadge tone="info">You voted</StatusBadge> : null}
          <span className="type-meta text-ink-muted">{optionCount} options</span>
          {ballotCount !== undefined && ballotCount !== null ? (
            <span className="type-meta tabular-nums text-ink-muted">
              {ballotCount} response{ballotCount === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>
        <h3 className="mt-4 text-2xl font-extrabold leading-[1.05] tracking-tight transition-colors group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-3xl">
          {title}
        </h3>
        <p className="mt-2 line-clamp-3 max-w-2xl text-sm font-medium leading-relaxed text-ink-muted">
          {description}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
          <span className="type-meta text-ink-muted">
            Closes {formatInAppZone(closesAt, "dd MMM yyyy, HH:mm")}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-[#b7c6c2] px-3 py-1.5 text-[0.75rem] font-extrabold uppercase tracking-[0.08em] transition-transform group-hover:translate-x-0.5">
            Open poll <IconArrowRight className="size-3.5" />
          </span>
        </div>
      </Link>
    </article>
  );
}
