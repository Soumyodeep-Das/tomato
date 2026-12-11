export type ActionErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "INVALID_STATE_TRANSITION"
  | "INTERNAL_ERROR";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | {
      success: false;
      error: {
        code: ActionErrorCode;
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
    };

export class DomainError extends Error {
  readonly code: ActionErrorCode;
  readonly statusCode: number;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    code: ActionErrorCode,
    message: string,
    statusCode: number,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

export class UnauthenticatedError extends DomainError {
  constructor(message = "Authentication is required.") {
    super("UNAUTHENTICATED", message, 401);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = "You do not have permission to perform this action.") {
    super("FORBIDDEN", message, 403);
  }
}

export class NotFoundError extends DomainError {
  constructor(message = "The requested resource was not found.") {
    super("NOT_FOUND", message, 404);
  }
}

export class ValidationError extends DomainError {
  constructor(
    message = "Please review the highlighted fields.",
    fieldErrors?: Record<string, string[]>
  ) {
    super("VALIDATION_ERROR", message, 400, fieldErrors);
  }
}

export class ConflictError extends DomainError {
  constructor(message = "This action conflicts with existing data.") {
    super("CONFLICT", message, 409);
  }
}

export class InvalidStateTransitionError extends DomainError {
  constructor(message = "This action is not allowed in the current state.") {
    super("INVALID_STATE_TRANSITION", message, 422);
  }
}

export function actionOk<T>(data: T): ActionResult<T> {
  return { success: true, data };
}

export function actionFail<T = never>(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>
): ActionResult<T> {
  return {
    success: false,
    error: { code, message, fieldErrors },
  };
}

export function mapErrorToActionResult<T = never>(
  err: unknown,
  fallbackMessage = "Something went wrong. Please try again."
): ActionResult<T> {
  if (err instanceof DomainError) {
    return actionFail(err.code, err.message, err.fieldErrors);
  }
  console.error("[DomainActionError]", err);
  return actionFail("INTERNAL_ERROR", fallbackMessage);
}
