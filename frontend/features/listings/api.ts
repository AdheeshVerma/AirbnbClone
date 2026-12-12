import { z } from "zod";

import { apiRequest } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import {
  bookedDateRangeSchema,
  listingDetailSchema,
  listingFilterParamsSchema,
  listingFormInputSchema,
  listingSummarySchema,
  paginatedListingsSchema,
  type BookedDateRange,
  type ListingDetail,
  type ListingFilterParams,
  type ListingFormInput,
  type ListingSummary,
  type PaginatedListings,
} from "@/features/listings/schemas";

export async function fetchListings(params: ListingFilterParams = {}): Promise<PaginatedListings> {
  const parsedParams = listingFilterParamsSchema.safeParse(params);
  if (!parsedParams.success) {
    throw new ApiError({
      code: "VALIDATION_ERROR",
      message: parsedParams.error.issues[0]?.message ?? "Invalid search filters.",
      status: null,
      kind: "validation",
    });
  }

  return apiRequest({
    path: "/api/listings",
    query: {
      location: parsedParams.data.location,
      min_price_cents: parsedParams.data.min_price_cents,
      max_price_cents: parsedParams.data.max_price_cents,
      guests: parsedParams.data.guests,
      property_type: parsedParams.data.property_type,
      page: parsedParams.data.page ?? 1,
      page_size: parsedParams.data.page_size ?? 12,
    },
    outputSchema: paginatedListingsSchema,
  });
}

export async function fetchListingById(listingId: number): Promise<ListingDetail> {
  if (!Number.isInteger(listingId) || listingId <= 0) {
    throw new ApiError({
      code: "VALIDATION_ERROR",
      message: "Invalid listing ID.",
      status: null,
      kind: "validation",
    });
  }

  return apiRequest({
    path: `/api/listings/${listingId}`,
    outputSchema: listingDetailSchema,
  });
}

export async function fetchListingAvailability(listingId: number): Promise<BookedDateRange[]> {
  if (!Number.isInteger(listingId) || listingId <= 0) {
    throw new ApiError({
      code: "VALIDATION_ERROR",
      message: "Invalid listing ID.",
      status: null,
      kind: "validation",
    });
  }

  return apiRequest({
    path: `/api/listings/${listingId}/availability`,
    outputSchema: z.array(bookedDateRangeSchema),
  });
}

export async function fetchHostListings(): Promise<ListingSummary[]> {
  return apiRequest({
    path: "/api/host/listings",
    outputSchema: z.array(listingSummarySchema),
  });
}

export async function createListing(input: ListingFormInput): Promise<ListingDetail> {
  return apiRequest({
    path: "/api/listings",
    method: "POST",
    body: input,
    inputSchema: listingFormInputSchema,
    outputSchema: listingDetailSchema,
  });
}

export async function updateListing(
  listingId: number,
  input: ListingFormInput,
): Promise<ListingDetail> {
  if (!Number.isInteger(listingId) || listingId <= 0) {
    throw new ApiError({
      code: "VALIDATION_ERROR",
      message: "Invalid listing ID.",
      status: null,
      kind: "validation",
    });
  }
  return apiRequest({
    path: `/api/listings/${listingId}`,
    method: "PUT",
    body: input,
    inputSchema: listingFormInputSchema,
    outputSchema: listingDetailSchema,
  });
}

export async function deleteListing(listingId: number): Promise<void> {
  if (!Number.isInteger(listingId) || listingId <= 0) {
    throw new ApiError({
      code: "VALIDATION_ERROR",
      message: "Invalid listing ID.",
      status: null,
      kind: "validation",
    });
  }
  return apiRequest({
    path: `/api/listings/${listingId}`,
    method: "DELETE",
    outputSchema: z.undefined(),
  });
}
