import { ok, fail } from "@/lib/api";
import { NotFoundError } from "@/lib/errors";
import { getPollResults } from "@/lib/services/poll-service";
import { prisma } from "@/lib/db/client";
import { canViewPollResults } from "@/lib/voting/rules";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdministrator } from "@/lib/auth/permissions";
import { resolveVisitorHash } from "@/lib/anonymous/identity";
import { hasVisitorVoted } from "@/lib/services/voting-service";

/**
 * GET /api/polls/[id]/results
 * Aggregate counts only. Visibility is enforced server-side from the poll's
 * configuration and the caller's own vote state — never from client input.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const poll = await prisma.poll.findUnique({ where: { id } });
    if (!poll) throw new NotFoundError("Poll not found.");

    const user = await getCurrentUser();
    const administrator = user ? isAdministrator(user.permissions) : false;
    const visitorHash = await resolveVisitorHash();
    const hasVoted = visitorHash
      ? await hasVisitorVoted(poll.id, visitorHash)
      : false;

    const visible = canViewPollResults(
      poll,
      { hasVoted, isAdministrator: administrator },
      new Date(),
    );
    if (!visible) {
      return ok({ visible: false, hasVoted });
    }

    const results = await getPollResults(poll.id);
    return ok({ visible: true, hasVoted, results });
  } catch (error) {
    return fail(error);
  }
}