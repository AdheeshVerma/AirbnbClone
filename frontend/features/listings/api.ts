import { apiRequest } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import {
  listingFilterParamsSchema,
  paginatedListingsSchema,
  type ListingFilterParams,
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
