import { ok, fail } from "@/lib/api";
import { readVisitorToken } from "@/lib/anonymous/identity";
import { ensureVisitor } from "@/lib/services/visitor-service";

/**
 * GET /api/anon/session
 * Ensure this browser has an anonymous identity cookie (`paavai_anon`), minting
 * one when missing, and refresh the visitor's last-seen record. The cookie holds
 * an opaque random token; only its peppered hash is ever stored.
 */
export async function GET() {
  try {
    const existing = await readVisitorToken();
    await ensureVisitor();
    return ok({ created: !existing });
  } catch (error) {
    return fail(error);
  }
}