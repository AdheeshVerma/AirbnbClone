import { z } from "zod";

import { userPublicSchema } from "@/features/users/schemas";

export const listingSummarySchema = z.object({
  id: z.number().int().positive(),
  host_id: z.number().int().positive(),
  title: z.string(),
  location: z.string(),
  city: z.string(),
  country: z.string(),
  property_type: z.string(),
  price_per_night_cents: z.number().int().positive(),
  cleaning_fee_cents: z.number().int().nonnegative(),
  max_guests: z.number().int().positive(),
  bedrooms: z.number().int().nonnegative(),
  beds: z.number().int().positive(),
  bathrooms: z.number().positive(),
  image_url: z.string(),
  rating: z.number(),
  review_count: z.number().int().nonnegative(),
  is_active: z.boolean(),
});

export const listingDetailSchema = listingSummarySchema.extend({
  description: z.string(),
  image_urls: z.array(z.string()),
  amenities: z.array(z.string()),
  created_at: z.string(),
  updated_at: z.string(),
  host: userPublicSchema,
});

export const paginatedListingsSchema = z.object({
  items: z.array(listingSummarySchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
  total_pages: z.number().int().positive(),
});

export const listingFilterParamsSchema = z.object({
  location: z.string().max(120).optional(),
  min_price_cents: z.number().int().nonnegative().optional(),
  max_price_cents: z.number().int().nonnegative().optional(),
  guests: z.number().int().positive().max(32).optional(),
  property_type: z.string().max(60).optional(),
  page: z.number().int().positive().optional(),
  page_size: z.number().int().positive().max(50).optional(),
});

export const listingFormInputSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(160),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(4000),
  location: z.string().trim().min(2, "Location is required.").max(160),
  city: z.string().trim().min(2, "City is required.").max(80),
  country: z.string().trim().min(2, "Country is required.").max(80),
  property_type: z.string().trim().min(2, "Property type is required.").max(60),
  price_per_night_cents: z.number().int().positive("Nightly price must be greater than zero."),
  cleaning_fee_cents: z.number().int().nonnegative("Cleaning fee cannot be negative."),
  max_guests: z.number().int().positive("Guest capacity must be at least 1.").max(32),
  bedrooms: z.number().int().nonnegative().max(30),
  beds: z.number().int().positive().max(50),
  bathrooms: z.number().positive().max(30),
  image_url: z.string().trim().min(1, "Cover image URL is required.").max(500),
  image_urls: z.array(z.string().trim().min(1)).default([]),
  amenities: z.array(z.string().trim().min(1)).default([]),
});

export type ListingSummary = z.infer<typeof listingSummarySchema>;
export type ListingDetail = z.infer<typeof listingDetailSchema>;
export type PaginatedListings = z.infer<typeof paginatedListingsSchema>;
export type ListingFilterParams = z.infer<typeof listingFilterParamsSchema>;
export type ListingFormInput = z.infer<typeof listingFormInputSchema>;

export const bookedDateRangeSchema = z.object({
  check_in: z.string(),
  check_out: z.string(),
});

export type BookedDateRange = z.infer<typeof bookedDateRangeSchema>;

export const PROPERTY_TYPES = ["House", "Apartment", "Cabin", "Villa", "Loft"] as const;
