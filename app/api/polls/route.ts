import { ok, fail } from "@/lib/api";
import { listPollsForVisitor } from "@/lib/services/poll-service";

/**
 * GET /api/polls — anonymous poll discovery. Returns visitor-visible polls
 * (effective-OPEN plus recently closed) with their aggregate ballot counts.
 */
export async function GET() {
  try {
    const rows = await listPollsForVisitor(null);
    return ok({
      items: rows.map(({ poll, effectiveStatus }) => ({
        id: poll.id,
        slug: poll.slug,
        title: poll.title,
        description: poll.description,
        effectiveStatus,
        closesAt: poll.closesAt.toISOString(),
        allowMultiple: poll.allowMultiple,
        optionCount: poll.options.length,
        ballotCount: poll._count?.ballots ?? 0,
        resultsVisibility: poll.resultsVisibility,
      })),
    });
  } catch (error) {
    return fail(error);
  }
}