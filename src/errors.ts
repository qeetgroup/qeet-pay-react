/**
 * An RFC-7807 (`application/problem+json`) body as returned by the Qeet Pay
 * platform. The gateway sends `title` + `status` (and often `detail`); validation
 * failures add a field-keyed `errors` map. Extra members are preserved.
 */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  /** Field-level validation messages (`{ field: message }`), on 400s. */
  errors?: Record<string, string>;
  [key: string]: unknown;
}

/** Thrown/returned for every failed Qeet Pay API call from the browser. */
export class ApiError extends Error {
  readonly status: number;
  /** Machine-readable code, derived from `type` or `http_{status}`. */
  readonly code: string;
  readonly title?: string;
  readonly detail?: string;
  readonly type?: string;
  readonly instance?: string;
  /** Field-level validation messages, when the failure was a 400 validation error. */
  readonly errors?: Record<string, string>;
  readonly requestId?: string;
  /** The raw problem body, for anything not surfaced as a named field. */
  readonly problem?: ProblemDetail;

  constructor(params: {
    status: number;
    code?: string;
    message?: string;
    title?: string;
    detail?: string;
    type?: string;
    instance?: string;
    errors?: Record<string, string>;
    requestId?: string;
    problem?: ProblemDetail;
  }) {
    super(params.message ?? params.detail ?? params.title ?? `request failed with status ${params.status}`);
    this.name = "ApiError";
    this.status = params.status;
    this.code = params.code ?? deriveCode(params.type, params.status);
    this.title = params.title;
    this.detail = params.detail;
    this.type = params.type;
    this.instance = params.instance;
    this.errors = params.errors;
    this.requestId = params.requestId;
    this.problem = params.problem;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  /** Builds an `ApiError` from a parsed RFC-7807 problem body. */
  static fromProblem(status: number, problem: ProblemDetail | undefined, requestId?: string): ApiError {
    const p = problem ?? {};
    return new ApiError({
      status: typeof p.status === "number" ? p.status : status,
      title: str(p.title),
      detail: str(p.detail),
      type: str(p.type),
      instance: str(p.instance),
      errors: isRecord(p.errors) ? (p.errors as Record<string, string>) : undefined,
      requestId,
      problem: isRecord(problem) ? problem : undefined,
    });
  }

  isBadRequest(): boolean {
    return this.status === 400;
  }
  isUnauthorized(): boolean {
    return this.status === 401;
  }
  isForbidden(): boolean {
    return this.status === 403;
  }
  isNotFound(): boolean {
    return this.status === 404;
  }
  isConflict(): boolean {
    return this.status === 409;
  }
  /** A validation failure (`400` carrying a field-keyed `errors` map). */
  isValidation(): boolean {
    return this.status === 400 && !!this.errors;
  }
  isRateLimited(): boolean {
    return this.status === 429;
  }
}

function deriveCode(type: string | undefined, status: number): string {
  if (type && type !== "about:blank") {
    // A problem `type` URI's last path segment is a stable-enough code.
    const seg = type.split(/[/#]/).filter(Boolean).pop();
    if (seg) return seg;
  }
  return `http_${status}`;
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
