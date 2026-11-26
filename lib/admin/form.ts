import type { z } from "zod";
import { toAppError } from "@/lib/errors";
import { fieldErrorsFromZod } from "@/lib/validation/helpers";
import type { ActionState } from "@/components/ui/form-message";

/**
 * Helpers shared by the administrative server actions. Kept deliberately small:
 * they normalise `FormData` access and translate thrown domain errors into the
 * `ActionState` shape <FormMessage> renders.
 */

/** The signature a form-bound server action must have for `useActionState`. */
export type FormAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function stringField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export function checkboxField(formData: FormData, name: string): boolean {
  const value = formData.get(name);
  return value === "on" || value === "true" || value === "1";
}

/** Parse a hidden field containing JSON, falling back when absent/invalid. */
export function jsonField<T>(formData: FormData, name: string, fallback: T): T {
  const raw = formData.get(name);
  if (typeof raw !== "string" || raw.trim() === "") return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function zodFailure(error: z.ZodError): ActionState {
  return {
    ok: false,
    message: "Please correct the highlighted fields.",
    fieldErrors: fieldErrorsFromZod(error),
  };
}

export function failureState(error: unknown): ActionState {
  const appError = toAppError(error);
  return {
    ok: false,
    message: appError.message,
    fieldErrors: appError.fieldErrors,
  };
}

export function successState(message: string): ActionState {
  return { ok: true, message };
}
