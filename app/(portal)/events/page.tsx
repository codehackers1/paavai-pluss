import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { EventFilters } from "@/components/events/event-filters";
import { EventCard } from "@/components/events/event-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import {
  getInterestBreakdown,
  listPublishedEvents,
} from "@/lib/services/event-service";
import { eventCategorySchema } from "@/lib/validation/event";

export const metadata: Metadata = { title: "Events" };
export const dynamic = "force-dynamic";

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const params = await searchParams;
  const category = eventCategorySchema.safeParse(params.category).success
    ? eventCategorySchema.parse(params.category)
    : undefined;
  const page = Number.parseInt(params.page ?? "1", 10);

  const result = await listPublishedEvents({
    q: params.q,
    category,
    page: Number.isNaN(page) ? 1 : page,
  });

  const breakdown = await getInterestBreakdown(result.items.map((event) => event.id));

  return (
    <Container size="default" className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Campus calendar"
        title="Events"
        description="Everything happening on campus, filterable by category. Express interest in anything that sounds good — no account needed."
        descriptionClassName="text-base font-semibold text-black"
      />

      <div className="mt-8">
        <EventFilters
          action="/events"
          q={params.q}
          category={category}
        />
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {result.items.length === 0 ? (
          <EmptyState
            title="No events match your filters"
            description="Try a different search or category."
          />
        ) : (
          result.items.map((event) => {
            const meter = breakdown.get(event.id);
            return (
              <EventCard
                key={event.id}
                event={event}
                meter={
                  meter
                    ? { interested: meter.interested, notInterested: meter.notInterested }
                    : null
                }
              />
            );
          })
        )}
      </div>

      {result.totalPages > 1 ? (
        <div className="mt-10">
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            buildHref={(next) => {
              const url = new URL("/events", "http://local");
              if (params.q) url.searchParams.set("q", params.q);
              if (category) url.searchParams.set("category", category);
              if (next > 1) url.searchParams.set("page", String(next));
              return `${url.pathname}${url.search}`;
            }}
          />
        </div>
      ) : null}
    </Container>
  );
}