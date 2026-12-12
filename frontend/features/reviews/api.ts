import { z } from "zod";

import {
  reviewInputSchema,
  reviewResponseSchema,
  type ReviewInput,
  type ReviewResponse,
} from "@/features/reviews/schemas";
import { apiRequest } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";

export async function fetchListingReviews(listingId: number): Promise<ReviewResponse[]> {
  if (!Number.isInteger(listingId) || listingId <= 0) {
    throw new ApiError({
      code: "VALIDATION_ERROR",
      message: "Invalid listing ID.",
      status: null,
      kind: "validation",
    });
  }
  return apiRequest({
    path: `/api/listings/${listingId}/reviews`,
    outputSchema: z.array(reviewResponseSchema),
  });
}

export async function createReview(
  listingId: number,
  input: ReviewInput,
): Promise<ReviewResponse> {
  return apiRequest({
    path: `/api/listings/${listingId}/reviews`,
    method: "POST",
    body: input,
    inputSchema: reviewInputSchema,
    outputSchema: reviewResponseSchema,
  });
}

export async function updateReview(
  reviewId: number,
  input: ReviewInput,
): Promise<ReviewResponse> {
  return apiRequest({
    path: `/api/reviews/${reviewId}`,
    method: "PUT",
    body: input,
    inputSchema: reviewInputSchema,
    outputSchema: reviewResponseSchema,
  });
}

export async function deleteReview(reviewId: number): Promise<void> {
  return apiRequest({
    path: `/api/reviews/${reviewId}`,
    method: "DELETE",
    outputSchema: z.undefined(),
  });
}
