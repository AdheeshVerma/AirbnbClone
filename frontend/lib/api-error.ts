import { z } from "zod";

export const apiErrorPayloadSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export type ApiErrorKind = "http" | "network" | "contract" | "validation";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number | null;
  readonly kind: ApiErrorKind;

  constructor(params: { code: string; message: string; status: number | null; kind: ApiErrorKind }) {
    super(params.message);
    this.name = "ApiError";
    this.code = params.code;
    this.status = params.status;
    this.kind = params.kind;
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (error instanceof z.ZodError) {
    const firstIssue = error.issues[0];
    return new ApiError({
      code: "VALIDATION_ERROR",
      message: firstIssue?.message ?? "Invalid input provided.",
      status: null,
      kind: "validation",
    });
  }
  if (error instanceof Error) {
    return new ApiError({
      code: "NETWORK_ERROR",
      message: "Unable to reach the server. Please check your connection and try again.",
      status: null,
      kind: "network",
    });
  }
  return new ApiError({
    code: "UNKNOWN_ERROR",
    message: "An unexpected error occurred.",
    status: null,
    kind: "network",
  });
}

export function getUserFacingErrorMessage(error: unknown): string {
  return normalizeApiError(error).message;
}
