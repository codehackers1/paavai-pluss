import Link from "next/link";
import { formatDateRange } from "@/lib/dates";
import { StatusBadge } from "@/components/ui/status-badge";
import { IconArrowRight } from "@/components/ui/icons";
import type { Event } from "@prisma/client";

type EventCardData = Pick<
  Event,
  "id" | "slug" | "title" | "summary" | "category" | "location" | "startsAt" | "endsAt"
> & { _count?: { interests: number } };

export function EventCard({
  event,
  meter,
}: {
  event: EventCardData;
  /** Live interest meter: share of devices interested, from real reactions. */
  meter?: { interested: number; notInterested: number } | null;
}) {
  const total = meter ? meter.interested + meter.notInterested : null;
  const pct =
    meter && total && total > 0
      ? Math.round((meter.interested / total) * 100)
      : 0;

  return (
    <article className="group h-full">
      <Link
        href={`/events/${event.slug}`}
        className="flex h-full flex-col rounded-2xl border-2 border-black bg-white p-5 transition-transform duration-200 hover:-translate-y-1 neo-shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StatusBadge tone="info">{event.category}</StatusBadge>
          <span className="type-meta text-ink-muted">
            {formatDateRange(event.startsAt, event.endsAt)}
          </span>
        </div>
        <h3 className="mt-4 text-2xl font-extrabold leading-[1.05] tracking-tight transition-colors group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-3xl">
          {event.title}
        </h3>
        <p className="mt-2 line-clamp-3 max-w-2xl text-sm font-medium leading-relaxed text-ink-muted">
          {event.summary}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5 text-xs font-medium text-ink-muted">
          <span>{event.location}</span>
          {meter && total !== null ? (
            <span className="tabular-nums">
              {pct}% interested · {total} device{total === 1 ? "" : "s"} reacted
            </span>
          ) : event._count ? (
            <span>{event._count.interests} interested</span>
          ) : null}
          <span className="ml-auto inline-flex items-center gap-1 rounded-lg border-2 border-black bg-[#ffe17c] px-3 py-1.5 text-[0.75rem] font-extrabold uppercase tracking-[0.08em] transition-transform group-hover:translate-x-0.5">
            View event <IconArrowRight className="size-3.5" />
          </span>
        </div>
        {meter && total !== null && total > 0 ? (
          <div
            className="mt-4 h-3 w-full max-w-sm overflow-hidden rounded-full border-2 border-black bg-[#b7c6c2]"
            role="img"
            aria-label={`${pct}% of reacted devices are interested in ${event.title}`}
          >
            <div
              className="h-full rounded-full bg-[#171e19]"
              style={{ width: `${pct}%` }}
            />
          </div>
        ) : null}
      </Link>
    </article>
  );
}

export function EventCategoryBadge({ category }: { category: string }) {
  return <StatusBadge tone="info">{category}</StatusBadge>;
}
