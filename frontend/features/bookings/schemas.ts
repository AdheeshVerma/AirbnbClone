import { z } from "zod";

import { listingSummarySchema } from "@/features/listings/schemas";
import { userPublicSchema } from "@/features/users/schemas";

export const bookingStatusSchema = z.enum(["confirmed", "cancelled"]);

const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a valid date.");

export const createBookingInputSchema = z
  .object({
    listing_id: z.number().int().positive(),
    check_in: isoDateSchema,
    check_out: isoDateSchema,
    guests: z.number().int().positive("At least 1 guest is required.").max(32),
  })
  .refine((data) => data.check_out > data.check_in, {
    message: "Check-out date must be after check-in date.",
    path: ["check_out"],
  });

export const bookingResponseSchema = z.object({
  id: z.number().int().positive(),
  listing_id: z.number().int().positive(),
  guest_id: z.number().int().positive(),
  check_in: z.string(),
  check_out: z.string(),
  guests: z.number().int().positive(),
  nights: z.number().int().positive(),
  nightly_rate_cents: z.number().int().positive(),
  subtotal_cents: z.number().int().positive(),
  cleaning_fee_cents: z.number().int().nonnegative(),
  service_fee_cents: z.number().int().nonnegative(),
  total_price_cents: z.number().int().positive(),
  status: bookingStatusSchema,
  created_at: z.string(),
  updated_at: z.string(),
});

export const bookingDetailSchema = bookingResponseSchema.extend({
  listing: listingSummarySchema,
  guest: userPublicSchema,
});

export type BookingStatus = z.infer<typeof bookingStatusSchema>;
export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;
export type BookingDetail = z.infer<typeof bookingDetailSchema>;
