/**
 * Domain error hierarchy. Services throw these; API routes and server actions
 * convert them into safe, consistent responses. Messages are deliberately
 * user-facing and never leak internal detail.
 */

export type FieldErrors = Record<string, string[]>;

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fieldErrors?: FieldErrors;

  constructor(
    code: string,
    message: string,
    status = 400,
    fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export class ValidationError extends AppError {
  constructor(message = "The submitted data is invalid.", fieldErrors?: FieldErrors) {
    super("VALIDATION_ERROR", message, 422, fieldErrors);
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = "You must sign in to continue.") {
    super("UNAUTHENTICATED", message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super("FORBIDDEN", message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "The requested resource was not found.") {
    super("NOT_FOUND", message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = "This action conflicts with the current state.") {
    super("CONFLICT", message, 409);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many attempts. Please try again later.", retryAfterSeconds?: number) {
    super("RATE_LIMITED", message, 429);
    this.retryAfterSeconds = retryAfterSeconds;
  }
  retryAfterSeconds?: number;
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/** Normalise any thrown value into a safe AppError for the transport layer. */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  // Never surface raw internal errors (which may contain SQL or stack detail).
  return new AppError("INTERNAL_ERROR", "Something went wrong. Please try again.", 500);
}
