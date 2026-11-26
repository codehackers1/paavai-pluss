import { AuditOutcome, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/client";

/**
 * Append-only audit log for security-relevant operations.
 *
 * Deliberately never records vote choices, ballot contents, plaintext
 * identifiers, or IP addresses — IPs are stored only as a peppered hash.
 */

export interface AuditInput {
  actorUserId?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  outcome?: AuditOutcome;
  ipHash?: string | null;
  userAgentHash?: string | null;
  metadata?: Prisma.InputJsonValue | null;
}

export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        outcome: input.outcome ?? AuditOutcome.SUCCESS,
        ipHash: input.ipHash ?? null,
        userAgentHash: input.userAgentHash ?? null,
        metadata: input.metadata ?? Prisma.JsonNull,
      },
    });
  } catch (error) {
    // Auditing must never break the primary operation.
    console.error("[audit] failed to persist audit event", input.action, error);
  }
}

export interface AuditLogQuery {
  action?: string;
  actorUserId?: string;
  from?: Date;
  to?: Date;
  page?: number;
  pageSize?: number;
}

export async function listAuditLogs(query: AuditLogQuery) {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 25));
  const where: Prisma.AuditLogWhereInput = {};
  if (query.action) where.action = { contains: query.action };
  if (query.actorUserId) where.actorUserId = query.actorUserId;
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: query.from } : {}),
      ...(query.to ? { lte: query.to } : {}),
    };
  }

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { actor: { select: { email: true, name: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { items, total, page, pageSize };
}
