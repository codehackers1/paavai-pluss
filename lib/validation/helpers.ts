import { z } from "zod";

/** Convert a Zod error into a `{ field: [messages] }` map for form display. */
export function fieldErrorsFromZod(error: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    const existing = out[key] ?? [];
    existing.push(issue.message);
    out[key] = existing;
  }
  return out;
}

/** First error message for a field, if any. */
export function firstFieldError(
  errors: Record<string, string[]> | undefined,
  field: string,
): string | undefined {
  return errors?.[field]?.[0];
}

/** Shared helpers used across validation schemas. */

/** Treat a HTML checkbox value as a boolean. */
export const checkboxBoolean = z.preprocess(
  (value) => value === true || value === "true" || value === "on" || value === "1",
  z.boolean(),
);

/** Optional integer parsed from a string (empty string → undefined). */
export function optionalInt(min: number, max: number) {
  return z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) return undefined;
      if (typeof value === "string") {
        const parsed = Number.parseInt(value, 10);
        return Number.isNaN(parsed) ? value : parsed;
      }
      return value;
    },
    z.number().int().min(min).max(max).optional(),
  );
}

/**
 * A local wall-clock date-time as produced by <input type="datetime-local">.
 * Interpreted in the application timezone and converted to UTC by the service
 * layer (see lib/dates.ts).
 */
export const localDateTimeString = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/,
    "Enter a valid date and time, for example 2026-10-11T14:30.",
  );

export const trimmedString = (min: number, max: number, label = "This field") =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`);

export const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `This field must be at most ${max} characters.`)
    .optional()
    .transform((value) => (value === "" ? undefined : value));

export const searchQueryString = z
  .string()
  .trim()
  .max(120)
  .optional()
  .transform((value) => (value === "" ? undefined : value));
