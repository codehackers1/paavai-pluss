import { ok, fail } from "@/lib/api";
import { ensureVisitor } from "@/lib/services/visitor-service";
import { getRequestMetaFrom } from "@/lib/request-context";
import { hashIp } from "@/lib/security/hash";
import { inProcessThrottle } from "@/lib/security/rate-limit";
import { setEventInterest } from "@/lib/services/event-service";
import { ForbiddenError, ValidationError } from "@/lib/errors";

/**
 * POST /api/events/[id]/interest
 * Sets (or clears) an anonymous visitor's reaction to an event. The visitor is
 * identified by the `paavai_anon` cookie only — no account, no personal data.
 * Body: { "direction": "INTERESTED" | "NOT_INTERESTED" }
 * Sending the same direction twice clears the reaction (toggle).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const visitorHash = await ensureVisitor();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError("A valid JSON body is required.");
    }
    const direction =
      body && typeof body === "object" && "direction" in body
        ? (body as { direction?: unknown }).direction
        : undefined;
    if (direction !== "INTERESTED" && direction !== "NOT_INTERESTED") {
      throw new ValidationError(
        "The direction must be INTERESTED or NOT_INTERESTED.",
      );
    }

    const { ip } = getRequestMetaFrom(request);
    const throttle = inProcessThrottle(
      `interest:${visitorHash}:${hashIp(ip) ?? "unknown"}`,
      60,
      60_000,
    );
    if (!throttle.allowed) {
      throw new ForbiddenError("Too many requests. Please slow down.");
    }

    const { id } = await params;
    const result = await setEventInterest(id, visitorHash, direction);
    return ok({
      direction: result.direction,
      interested: result.interested,
      notInterested: result.notInterested,
      total: result.total,
    });
  } catch (error) {
    return fail(error);
  }
}