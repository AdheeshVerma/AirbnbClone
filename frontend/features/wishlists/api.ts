import { z } from "zod";

import { listingSummarySchema, type ListingSummary } from "@/features/listings/schemas";
import {
  wishlistIdsSchema,
  wishlistItemResponseSchema,
  type WishlistItemResponse,
} from "@/features/wishlists/schemas";
import { apiRequest } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";

export async function fetchWishlistListings(): Promise<ListingSummary[]> {
  return apiRequest({
    path: "/api/wishlists",
    outputSchema: z.array(listingSummarySchema),
  });
}

export async function fetchWishlistIds(): Promise<number[]> {
  return apiRequest({
    path: "/api/wishlists/ids",
    outputSchema: wishlistIdsSchema,
  });
}

export async function addListingToWishlist(listingId: number): Promise<WishlistItemResponse> {
  if (!Number.isInteger(listingId) || listingId <= 0) {
    throw new ApiError({
      code: "VALIDATION_ERROR",
      message: "Invalid listing ID.",
      status: null,
      kind: "validation",
    });
  }
  return apiRequest({
    path: `/api/wishlists/${listingId}`,
    method: "POST",
    outputSchema: wishlistItemResponseSchema,
  });
}

export async function removeListingFromWishlist(listingId: number): Promise<void> {
  if (!Number.isInteger(listingId) || listingId <= 0) {
    throw new ApiError({
      code: "VALIDATION_ERROR",
      message: "Invalid listing ID.",
      status: null,
      kind: "validation",
    });
  }
  return apiRequest({
    path: `/api/wishlists/${listingId}`,
    method: "DELETE",
    outputSchema: z.undefined(),
  });
}
