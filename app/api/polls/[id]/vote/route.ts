import { ok, fail } from "@/lib/api";
import { ensureVisitor } from "@/lib/services/visitor-service";
import { ValidationError } from "@/lib/errors";
import { submitBallot } from "@/lib/services/voting-service";
import { ballotSubmissionSchema } from "@/lib/validation/poll";
import { fieldErrorsFromZod } from "@/lib/validation/helpers";

/**
 * POST /api/polls/[id]/vote
 * Consumes a one-use credential and records a ballot inside a Serializable
 * transaction. The credential was issued to this device by /eligibility; the
 * ballot itself stores no visitor identifier.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await ensureVisitor();
    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError("A valid JSON body is required.");
    }

    const parsed = ballotSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("The ballot could not be validated.", fieldErrorsFromZod(parsed.error));
    }

    const result = await submitBallot({
      pollId: id,
      credentialToken: parsed.data.credentialToken,
      optionIds: parsed.data.optionIds,
    });

    return ok({
      receiptId: result.receiptId,
      submittedAt: result.submittedAt.toISOString(),
    });
  } catch (error) {
    return fail(error);
  }
}