import { prisma } from "@/lib/db/client";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import {
  isPollAcceptingBallots,
  validateBallotSelection,
} from "@/lib/voting/rules";
import {
  hashCredential,
  issueCredential,
  isValidCredentialFormat,
} from "@/lib/voting/tokens";

/**
 * VotingService — the privacy-critical core (anonymous model).
 *
 * Guarantees enforced here (and reinforced by DB constraints):
 *  1. An anonymous visitor (identified only by their `visitorHash`, a
 *     non-reversible digest of an opaque cookie) may obtain one credential per
 *     open poll.
 *  2. At most one credential per (poll, visitorHash) → at most one ballot per
 *     device per poll.
 *  3. A credential is single-use and expires; consumption is a compare-and-swap
 *     inside a Serializable transaction, so concurrent submissions cannot both
 *     succeed.
 *  4. The ballot table stores no visitor identifier — a ballot can never be
 *     linked back to a device, let alone a person.
 *
 * Because no identity is collected, "eligibility" means "an open poll on this
 * platform": every visitor can vote. There is no way to verify a voter is an
 * enrolled student without collecting identity — an accepted trade-off of the
 * anonymous product and documented in docs/PRIVACY.md.
 */

export interface IssuedEligibility {
  token: string;
  expiresAt: Date;
}

/**
 * Issue (or rotate) a one-use credential for an anonymous visitor, after
 * verifying that the poll is currently open. One credential per (poll, visitor)
 * — a fresh issue rotates any unconsumed credential so an old token is no
 * longer usable, and a consumed credential means the visitor already voted.
 */
export async function issueEligibilityCredential(
  pollId: string,
  visitorHash: string,
  now: Date = new Date(),
): Promise<IssuedEligibility> {
  const poll = await prisma.poll.findUnique({ where: { id: pollId } });
  if (!poll) throw new NotFoundError("Poll not found.");
  if (!isPollAcceptingBallots(poll, now)) {
    throw new ConflictError("This poll is not currently open for voting.");
  }

  const existing = await prisma.pollEligibilityToken.findUnique({
    where: { pollId_visitorHash: { pollId, visitorHash } },
  });

  if (existing?.consumedAt) {
    throw new ConflictError(
      "This device has already voted in this poll. One vote per device.",
    );
  }

  const issued = issueCredential(now);

  if (existing) {
    // Rotate the token so a previously viewed credential is no longer usable.
    await prisma.pollEligibilityToken.update({
      where: { id: existing.id },
      data: { tokenHash: issued.tokenHash, expiresAt: issued.expiresAt, issuedAt: now },
    });
  } else {
    await prisma.pollEligibilityToken.create({
      data: {
        pollId,
        visitorHash,
        tokenHash: issued.tokenHash,
        expiresAt: issued.expiresAt,
      },
    });
  }

  return { token: issued.token, expiresAt: issued.expiresAt };
}

export interface BallotResult {
  receiptId: string;
  submittedAt: Date;
}

/**
 * Submit a ballot. Runs in a Serializable transaction. The credential is
 * consumed with a `consumedAt: null` guard so two concurrent requests cannot
 * both create a ballot.
 */
export async function submitBallot(params: {
  pollId: string;
  credentialToken: string;
  optionIds: string[];
  now?: Date;
}): Promise<BallotResult> {
  const now = params.now ?? new Date();

  if (!isValidCredentialFormat(params.credentialToken)) {
    throw new ForbiddenError("Your voting credential is malformed.");
  }
  const tokenHash = hashCredential(params.credentialToken);

  return prisma.$transaction(
    async (tx) => {
      const poll = await tx.poll.findUnique({
        where: { id: params.pollId },
        include: { options: { select: { id: true } } },
      });
      if (!poll) throw new NotFoundError("Poll not found.");

      if (!isPollAcceptingBallots(poll, now)) {
        throw new ConflictError("This poll is not currently open for voting.");
      }

      const credential = await tx.pollEligibilityToken.findUnique({
        where: { tokenHash },
      });
      if (!credential || credential.pollId !== poll.id) {
        throw new ForbiddenError("Your voting credential is not valid for this poll.");
      }
      if (credential.consumedAt) {
        throw new ConflictError("This voting credential has already been used.");
      }
      if (credential.expiresAt.getTime() <= now.getTime()) {
        throw new ConflictError(
          "Your voting credential has expired. Reload the poll to continue.",
        );
      }

      const validOptionIds = new Set(poll.options.map((option) => option.id));
      const validation = validateBallotSelection(params.optionIds, validOptionIds, {
        allowMultiple: poll.allowMultiple,
        maxSelections: poll.maxSelections,
      });
      if (!validation.valid) {
        throw new ValidationError(validation.error ?? "Invalid selection.");
      }

      // Compare-and-swap: only one concurrent transaction can flip consumedAt.
      const consumed = await tx.pollEligibilityToken.updateMany({
        where: { id: credential.id, consumedAt: null },
        data: { consumedAt: now },
      });
      if (consumed.count !== 1) {
        throw new ConflictError("This voting credential has already been used.");
      }

      const ballot = await tx.pollBallot.create({
        data: {
          pollId: poll.id,
          submittedAt: now,
          choices: {
            create: params.optionIds.map((optionId) => ({ optionId })),
          },
        },
      });

      return { receiptId: ballot.id, submittedAt: ballot.submittedAt };
    },
    { isolationLevel: "Serializable" },
  );
}

/** Whether this visitor's device has already voted in the poll. */
export async function hasVisitorVoted(
  pollId: string,
  visitorHash: string,
): Promise<boolean> {
  const token = await prisma.pollEligibilityToken.findUnique({
    where: { pollId_visitorHash: { pollId, visitorHash } },
    select: { consumedAt: true },
  });
  return Boolean(token?.consumedAt);
}