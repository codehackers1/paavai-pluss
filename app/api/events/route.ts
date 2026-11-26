import { ok, fail } from "@/lib/api";
import { listPublishedEvents } from "@/lib/services/event-service";
import { eventCategorySchema } from "@/lib/validation/event";

/**
 * GET /api/events — anonymous event discovery. No authentication required; it
 * returns only visitor-visible (published / due) events.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const categoryParam = url.searchParams.get("category");
    const category = eventCategorySchema.safeParse(categoryParam).success
      ? eventCategorySchema.parse(categoryParam)
      : undefined;
    const page = Number.parseInt(url.searchParams.get("page") ?? "1", 10);

    const result = await listPublishedEvents({
      q: url.searchParams.get("q") ?? undefined,
      category,
      page: Number.isNaN(page) ? 1 : page,
    });

    return ok({
      items: result.items.map((event) => ({
        id: event.id,
        slug: event.slug,
        title: event.title,
        summary: event.summary,
        category: event.category,
        location: event.location,
        startsAt: event.startsAt.toISOString(),
        endsAt: event.endsAt.toISOString(),
        interests: event._count.interests,
      })),
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    });
  } catch (error) {
    return fail(error);
  }
}