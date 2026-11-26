import { PollStatus, Prisma } from "@prisma/client";
import type { Poll, PollOption } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { zonedLocalToUtc } from "@/lib/dates";
import { uniqueSlug } from "@/lib/utils";
import { resolveEffectivePollStatus } from "@/lib/voting/rules";
import { paginate, resolvePage, type Paginated } from "@/lib/pagination";
import { syncPollById } from "@/lib/integrations/sheets-sync";
import type { CurrentUser } from "@/lib/auth/session";
import type { PollFilterInput, PollFormInput } from "@/lib/validation/poll";

export type PollWithOptions = Poll & { options: PollOption[]; _count?: { ballots: number } };

function buildPollData(input: PollFormInput) {
  const opensAt = zonedLocalToUtc(input.opensAt);
  const closesAt = zonedLocalToUtc(input.closesAt);
  if (closesAt.getTime() <= opensAt.getTime()) {
    throw new ValidationError("The poll must close after it opens.", {
      closesAt: ["Choose a closing time after the opening time."],
    });
  }
  return {
    title: input.title,
    description: input.description,
    opensAt,
    closesAt,
    allowMultiple: input.allowMultiple,
    maxSelections: input.allowMultiple ? (input.maxSelections ?? 1) : 1,
    resultsVisibility: input.resultsVisibility,
  };
}

export async function createPoll(
  input: PollFormInput,
  actor: CurrentUser,
): Promise<PollWithOptions> {
  const data = buildPollData(input);
  const poll = await prisma.poll.create({
    data: {
      ...data,
      slug: uniqueSlug(input.title),
      status: PollStatus.DRAFT,
      createdBy: { connect: { id: actor.id } },
      options: {
        create: input.options.map((option, index) => ({
          label: option.label,
          description: option.description ?? null,
          position: index,
        })),
      },
    },
    include: { options: { orderBy: { position: "asc" } } },
  });
  syncPollById(poll.id);
  return poll;
}

export async function updatePoll(
  id: string,
  input: PollFormInput,
): Promise<PollWithOptions> {
  const existing = await prisma.poll.findUnique({
    where: { id },
    include: { _count: { select: { ballots: true } } },
  });
  if (!existing) throw new NotFoundError("Poll not found.");
  if (existing.status === PollStatus.ARCHIVED) {
    throw new ConflictError("Archived polls cannot be edited.");
  }

  const data = buildPollData(input);
  const hasBallots = existing._count.ballots > 0;

  const poll = await prisma.$transaction(async (tx) => {
    if (!hasBallots) {
      // Safe to restructure options: no ballots reference them yet.
      await tx.pollOption.deleteMany({ where: { pollId: id } });
      await tx.poll.update({
        where: { id },
        data: {
          ...data,
          options: {
            create: input.options.map((option, index) => ({
              label: option.label,
              description: option.description ?? null,
              position: index,
            })),
          },
        },
      });
    } else {
      // Ballots exist — only non-structural fields may change.
      await tx.poll.update({ where: { id }, data });
    }
    return tx.poll.findUniqueOrThrow({
      where: { id },
      include: { options: { orderBy: { position: "asc" } } },
    });
  });
  syncPollById(poll.id);
  return poll;
}

export type PollTransition = "publish" | "close" | "archive";

const ALLOWED_POLL_TRANSITIONS: Record<PollStatus, PollStatus[]> = {
  DRAFT: ["OPEN", "SCHEDULED", "ARCHIVED"],
  SCHEDULED: ["OPEN", "DRAFT", "ARCHIVED"],
  OPEN: ["CLOSED", "ARCHIVED"],
  CLOSED: ["ARCHIVED", "OPEN"],
  ARCHIVED: [],
};

export async function transitionPoll(
  id: string,
  transition: PollTransition,
): Promise<Poll> {
  const existing = await prisma.poll.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Poll not found.");

  let target: PollStatus;
  switch (transition) {
    case "publish":
      target = PollStatus.OPEN;
      break;
    case "close":
      target = PollStatus.CLOSED;
      break;
    case "archive":
      target = PollStatus.ARCHIVED;
      break;
  }

  if (!ALLOWED_POLL_TRANSITIONS[existing.status].includes(target)) {
    throw new ConflictError(
      `A poll cannot move from ${existing.status} to ${target}.`,
    );
  }

  const poll = await prisma.poll.update({
    where: { id },
    data: {
      status: target,
      publishedAt: transition === "publish" ? new Date() : existing.publishedAt,
      closedAt: transition === "close" ? new Date() : existing.closedAt,
      archivedAt: transition === "archive" ? new Date() : existing.archivedAt,
    },
  });
  syncPollById(poll.id);
  return poll;
}

export async function listPollsForAdmin(
  filter: PollFilterInput,
): Promise<Paginated<PollWithOptions>> {
  const params = resolvePage(filter.page, 20);
  const where: Prisma.PollWhereInput = {};
  if (filter.status) where.status = filter.status;
  if (filter.q) {
    where.OR = [
      { title: { contains: filter.q, mode: "insensitive" } },
      { description: { contains: filter.q, mode: "insensitive" } },
    ];
  }
  const [items, total] = await Promise.all([
    prisma.poll.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: params.skip,
      take: params.take,
      include: {
        options: { orderBy: { position: "asc" } },
        _count: { select: { ballots: true } },
      },
    }),
    prisma.poll.count({ where }),
  ]);
  return paginate(items, total, params);
}

export async function getPollById(id: string) {
  return prisma.poll.findUnique({
    where: { id },
    include: { options: { orderBy: { position: "asc" } } },
  });
}

export async function getPollBySlug(slug: string) {
  return prisma.poll.findUnique({
    where: { slug },
    include: { options: { orderBy: { position: "asc" } } },
  });
}

export interface VisitorPollListItem {
  poll: PollWithOptions;
  effectiveStatus: PollStatus;
  hasVoted: boolean;
}

/**
 * Polls an anonymous visitor may see: effective-OPEN polls plus recently
 * closed ones. Every poll on the platform is open to every visitor — there is
 * no roster to restrict against. `hasVoted` reflects this device's state when a
 * visitor hash is available.
 */
export async function listPollsForVisitor(
  visitorHash: string | null,
  now: Date = new Date(),
): Promise<VisitorPollListItem[]> {
  const rows = await prisma.poll.findMany({
    where: { status: { in: [PollStatus.SCHEDULED, PollStatus.OPEN, PollStatus.CLOSED] } },
    orderBy: { closesAt: "desc" },
    take: 50,
    include: {
      options: { orderBy: { position: "asc" } },
      _count: { select: { ballots: true } },
    },
  });

  const votedIds = new Set<string>();
  if (visitorHash && rows.length > 0) {
    const tokens = await prisma.pollEligibilityToken.findMany({
      where: {
        visitorHash,
        consumedAt: { not: null },
        pollId: { in: rows.map((p) => p.id) },
      },
      select: { pollId: true },
    });
    tokens.forEach((token) => votedIds.add(token.pollId));
  }

  return rows.map((poll) => ({
    poll,
    effectiveStatus: resolveEffectivePollStatus(poll, now),
    hasVoted: votedIds.has(poll.id),
  }));
}

export interface PollResults {
  options: Array<{ id: string; label: string; count: number }>;
  totalBallots: number;
  totalSelections: number;
}

/** Aggregate results. Never exposes an option→voter mapping. */
export async function getPollResults(pollId: string): Promise<PollResults> {
  const [options, totalBallots] = await Promise.all([
    prisma.pollOption.findMany({
      where: { pollId },
      orderBy: { position: "asc" },
      include: { _count: { select: { choices: true } } },
    }),
    prisma.pollBallot.count({ where: { pollId } }),
  ]);

  const mapped = options.map((option) => ({
    id: option.id,
    label: option.label,
    count: option._count.choices,
  }));

  return {
    options: mapped,
    totalBallots,
    totalSelections: mapped.reduce((sum, option) => sum + option.count, 0),
  };
}