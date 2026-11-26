import { fail } from "@/lib/api";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { toCsv, type CsvValue } from "@/lib/csv";
import { recordAudit } from "@/lib/services/audit-service";
import {
  getCategoryComparison,
  getPollPerformance,
  getTopEvents,
  resolveRange,
} from "@/lib/services/analytics-service";
import { formatInAppZone } from "@/lib/dates";

/**
 * GET /api/admin/analytics/export — CSV export of aggregated analytics.
 *
 * `?dataset=polls|events|categories` (default polls). Requires analytics:read.
 * Exports contain only aggregate figures — never ballots, voters or identities.
 * The export itself is written to the audit log.
 */
export async function GET(request: Request) {
  try {
    const actor = await requirePermission(PERMISSIONS.ANALYTICS_READ);
    const url = new URL(request.url);
    const dataset = url.searchParams.get("dataset") ?? "polls";
    const range = resolveRange(
      url.searchParams.get("from") ?? undefined,
      url.searchParams.get("to") ?? undefined,
    );

    let rows: CsvValue[][];
    let filename: string;

    switch (dataset) {
      case "events": {
        const events = await getTopEvents(range, 1000);
        filename = "paavai-top-events.csv";
        rows = [
          ["rank", "event", "interests", "views", "score"],
          ...events.map((event, index) => [
            index + 1,
            event.title,
            event.interests,
            event.views,
            event.score,
          ]),
        ];
        break;
      }
      case "categories": {
        const categories = await getCategoryComparison(range);
        filename = "paavai-engagement-by-category.csv";
        rows = [
          ["category", "events", "interests"],
          ...categories.map((row) => [row.category, row.events, row.interests]),
        ];
        break;
      }
      default: {
        const polls = await getPollPerformance(1000);
        filename = "paavai-poll-performance.csv";
        rows = [
          ["poll", "status", "acceptedBallots", "reach", "participationPercent", "closesAt"],
          ...polls.map((poll) => [
            poll.title,
            poll.status,
            poll.acceptedBallots,
            poll.reach,
            poll.participationRate === null ? "" : (poll.participationRate * 100).toFixed(1),
            formatInAppZone(poll.closesAt, "yyyy-MM-dd HH:mm"),
          ]),
        ];
        break;
      }
    }

    const csv = toCsv(rows);

    await recordAudit({
      actorUserId: actor.id,
      action: "analytics.exported",
      entityType: "Analytics",
      metadata: {
        dataset,
        rows: Math.max(0, rows.length - 1),
        from: formatInAppZone(range.from, "yyyy-MM-dd"),
        to: formatInAppZone(range.to, "yyyy-MM-dd"),
      },
    });

    return new Response(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${filename}"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    return fail(error);
  }
}
