import { ok, fail } from "@/lib/api";
import { ensureVisitor } from "@/lib/services/visitor-service";
import { issueEligibilityCredential } from "@/lib/services/voting-service";

/**
 * POST /api/polls/[id]/eligibility
 * Issues a one-use, poll-scoped credential to the anonymous visitor identified
 * by the `paavai_anon` cookie (minting the cookie when absent). Every visitor of
 * an open poll is eligible — there is no roster. Never trusts a client-supplied
 * identity.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const visitorHash = await ensureVisitor();
    const { id } = await params;
    const issued = await issueEligibilityCredential(id, visitorHash);
    return ok({ token: issued.token, expiresAt: issued.expiresAt.toISOString() });
  } catch (error) {
    return fail(error);
  }
}