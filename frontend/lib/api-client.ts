import { z } from "zod";

import { ApiError, apiErrorPayloadSchema } from "@/lib/api-error";

const DEFAULT_API_BASE_URL = "http://localhost:8000";
const DEFAULT_TIMEOUT_MS = 10_000;

let activeUserId: number | null = null;

export function setActiveUserId(userId: number | null): void {
  activeUserId = userId;
}

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/$/, "");
}

export interface ApiRequestOptions<TInput = unknown, TOutput = unknown> {
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: TInput | FormData;
  inputSchema?: z.ZodType<TInput>;
  outputSchema: z.ZodType<TOutput>;
  userId?: number | null;
  timeoutMs?: number;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>,
): string {
  const url = new URL(`${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let rawBody: unknown = null;
  try {
    rawBody = await response.json();
  } catch {
    rawBody = null;
  }
  const parsed = apiErrorPayloadSchema.safeParse(rawBody);
  return new ApiError({
    code: parsed.success ? parsed.data.error.code : `HTTP_${response.status}`,
    message: parsed.success ? parsed.data.error.message : response.statusText || "Request failed.",
    status: response.status,
    kind: "http",
  });
}

export async function apiRequest<TInput = unknown, TOutput = unknown>(
  options: ApiRequestOptions<TInput, TOutput>,
): Promise<TOutput> {
  const isFormData = options.body instanceof FormData;
  let validatedBody: TInput | FormData | undefined = options.body;

  if (!isFormData && options.inputSchema && options.body !== undefined) {
    const parsedInput = options.inputSchema.safeParse(options.body);
    if (!parsedInput.success) {
      throw new ApiError({
        code: "VALIDATION_ERROR",
        message: parsedInput.error.issues[0]?.message ?? "Invalid request input.",
        status: null,
        kind: "validation",
      });
    }
    validatedBody = parsedInput.data;
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (validatedBody !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  const resolvedUserId = options.userId !== undefined ? options.userId : activeUserId;
  if (resolvedUserId !== null) {
    headers["X-User-Id"] = String(resolvedUserId);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(buildUrl(options.path, options.query), {
      method: options.method ?? "GET",
      headers,
      body:
        validatedBody === undefined
          ? undefined
          : isFormData
            ? (validatedBody as FormData)
            : JSON.stringify(validatedBody),
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError({
        code: "TIMEOUT",
        message: "The request timed out. Please try again.",
        status: null,
        kind: "network",
      });
    }
    throw new ApiError({
      code: "NETWORK_ERROR",
      message: "Unable to connect to the server. Make sure the backend is running.",
      status: null,
      kind: "network",
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    const parsedEmpty = options.outputSchema.safeParse(undefined);
    if (!parsedEmpty.success) {
      throw new ApiError({
        code: "CONTRACT_ERROR",
        message: "Received an unexpected empty response from the server.",
        status: response.status,
        kind: "contract",
      });
    }
    return parsedEmpty.data;
  }

  let rawData: unknown;
  try {
    rawData = await response.json();
  } catch {
    throw new ApiError({
      code: "CONTRACT_ERROR",
      message: "Received invalid JSON from the server.",
      status: response.status,
      kind: "contract",
    });
  }

  const parsedOutput = options.outputSchema.safeParse(rawData);
  if (!parsedOutput.success) {
    throw new ApiError({
      code: "CONTRACT_ERROR",
      message: "The server returned data in an unexpected format.",
      status: response.status,
      kind: "contract",
    });
  }
  return parsedOutput.data;
}
