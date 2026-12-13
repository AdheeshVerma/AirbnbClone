import {
  presignGetResponseSchema,
  uploadImageResponseSchema,
  type PresignGetResponse,
  type UploadImageResponse,
} from "@/features/media/schemas";
import { apiRequest } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";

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

  return apiRequest({
    path: "/api/media/upload",
    method: "POST",
    body: formData,
    userId,
    outputSchema: uploadImageResponseSchema,
    timeoutMs: 20_000,
  });
}

export async function fetchPresignedImageUrl(key: string): Promise<PresignGetResponse> {
  return apiRequest({
    path: "/api/media/presign-get",
    query: { key },
    outputSchema: presignGetResponseSchema,
  });
}
