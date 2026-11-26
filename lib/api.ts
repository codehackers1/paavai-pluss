import { NextResponse } from "next/server";
import { toAppError } from "@/lib/errors";

/** Consistent success envelope. */
export function ok<T extends Record<string, unknown>>(data: T, status = 200) {
  return NextResponse.json({ ok: true, ...data }, { status });
}

/** Consistent, safe error envelope — never leaks internal detail. */
export function fail(error: unknown) {
  const appError = toAppError(error);
  if (appError.status >= 500) {
    console.error("[api] internal error:", error);
  }
  return NextResponse.json(
    {
      ok: false,
      error: appError.message,
      code: appError.code,
      fieldErrors: appError.fieldErrors,
    },
    { status: appError.status },
  );
}
