import {
  presignGetResponseSchema,
  uploadImageResponseSchema,
  type PresignGetResponse,
  type UploadImageResponse,
} from "@/features/media/schemas";
import { apiRequest, getApiBaseUrl } from "@/lib/api-client";
import { ApiError, apiErrorPayloadSchema } from "@/lib/api-error";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function uploadListingImage(
  file: File,
  userId?: number | null,
): Promise<UploadImageResponse> {
  if (!ALLOWED_MIME.has(file.type)) {
    throw new ApiError({
      code: "UNSUPPORTED_IMAGE_TYPE",
      message: "Please select a JPEG, PNG, WebP, or GIF image.",
      status: null,
      kind: "validation",
    });
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new ApiError({
      code: "IMAGE_TOO_LARGE",
      message: "Image must be 5 MB or smaller.",
      status: null,
      kind: "validation",
    });
  }

  const formData = new FormData();
  formData.append("file", file);

  const headers: Record<string, string> = { Accept: "application/json" };
  if (userId) {
    headers["X-User-Id"] = String(userId);
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/media/upload`, {
      method: "POST",
      headers,
      body: formData,
      cache: "no-store",
    });
  } catch {
    throw new ApiError({
      code: "NETWORK_ERROR",
      message: "Unable to reach the server to upload the image.",
      status: null,
      kind: "network",
    });
  }

  let rawBody: unknown = null;
  try {
    rawBody = await response.json();
  } catch {
    rawBody = null;
  }

  if (!response.ok) {
    const parsedErr = apiErrorPayloadSchema.safeParse(rawBody);
    throw new ApiError({
      code: parsedErr.success ? parsedErr.data.error.code : `HTTP_${response.status}`,
      message: parsedErr.success
        ? parsedErr.data.error.message
        : response.statusText || "Image upload failed.",
      status: response.status,
      kind: "http",
    });
  }

  const parsed = uploadImageResponseSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new ApiError({
      code: "CONTRACT_ERROR",
      message: "Unexpected response format from image upload endpoint.",
      status: response.status,
      kind: "contract",
    });
  }
  return parsed.data;
}

export async function fetchPresignedImageUrl(key: string): Promise<PresignGetResponse> {
  return apiRequest({
    path: "/api/media/presign-get",
    query: { key },
    outputSchema: presignGetResponseSchema,
  });
}
