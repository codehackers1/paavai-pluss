import type {
  PollResultsVisibility,
  PollStatus,
} from "@prisma/client";

/**
 * Pure poll / voting rules — no I/O. These are the authoritative definitions
 * for poll timing, eligibility, ballot validity and result visibility, and are
 * exercised directly by the unit test suite.
 */

export interface PollWindow {
  status: PollStatus;
  opensAt: Date;
  closesAt: Date;
}

/**
 * The effective status given the wall clock. Administrators may leave a poll in
 * SCHEDULED or OPEN; the time window decides what students actually see so that
 * behaviour is identical across time zones (all times are stored as UTC).
 */
export function resolveEffectivePollStatus(poll: PollWindow, now: Date): PollStatus {
  switch (poll.status) {
    case "DRAFT":
    case "ARCHIVED":
    case "CLOSED":
      return poll.status;
    case "SCHEDULED":
    case "OPEN":
      if (now.getTime() < poll.opensAt.getTime()) return "SCHEDULED";
      if (now.getTime() > poll.closesAt.getTime()) return "CLOSED";
      return "OPEN";
    default:
      return poll.status;
  }
}

export function isPollAcceptingBallots(poll: PollWindow, now: Date): boolean {
  return resolveEffectivePollStatus(poll, now) === "OPEN";
}

export interface SelectionPolicy {
  allowMultiple: boolean;
  maxSelections: number;
}

export interface SelectionValidation {
  valid: boolean;
  error?: string;
}

/** Validate the chosen option ids against the poll's policy and its options. */
export function validateBallotSelection(
  optionIds: readonly string[],
  validOptionIds: ReadonlySet<string>,
  policy: SelectionPolicy,
): SelectionValidation {
  if (optionIds.length === 0) {
    return { valid: false, error: "Select at least one option." };
  }
  const unique = new Set(optionIds);
  if (unique.size !== optionIds.length) {
    return { valid: false, error: "Duplicate selections are not allowed." };
  }
  for (const id of unique) {
    if (!validOptionIds.has(id)) {
      return {
        valid: false,
        error: "One or more selected options do not belong to this poll.",
      };
    }
  }
  const max = policy.allowMultiple ? Math.max(1, policy.maxSelections) : 1;
  if (unique.size > max) {
    return {
      valid: false,
      error: `You may select at most ${max} option${max === 1 ? "" : "s"}.`,
    };
  }
  return { valid: true };
}

export interface ResultsVisibilityContext {
  hasVoted: boolean;
  isAdministrator: boolean;
}

export function canViewPollResults(
  poll: PollWindow & { resultsVisibility: PollResultsVisibility },
  context: ResultsVisibilityContext,
  now: Date,
): boolean {
  if (context.isAdministrator) return true;
  const status = resolveEffectivePollStatus(poll, now);
  switch (poll.resultsVisibility) {
    case "ALWAYS":
      return true;
    case "AFTER_VOTE":
      return context.hasVoted || status === "CLOSED";
    case "HIDDEN_UNTIL_CLOSE":
      return status === "CLOSED";
    case "ADMINS_ONLY":
      return false;
    default:
      return false;
  }
}

/** A credential is usable when it is unconsumed and not yet expired. */
export function isCredentialUsable(
  credential: { consumedAt: Date | null; expiresAt: Date },
  now: Date,
): boolean {
  if (credential.consumedAt) return false;
  return credential.expiresAt.getTime() > now.getTime();
}
