import { z } from "zod";

import { apiRequest } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import {
  bookingDetailSchema,
  createBookingInputSchema,
  type BookingDetail,
  type CreateBookingInput,
} from "@/features/bookings/schemas";

export async function createBooking(input: CreateBookingInput): Promise<BookingDetail> {
  return apiRequest({
    path: "/api/bookings",
    method: "POST",
    body: input,
    inputSchema: createBookingInputSchema,
    outputSchema: bookingDetailSchema,
  });
}

export async function fetchMyBookings(): Promise<BookingDetail[]> {
  return apiRequest({
    path: "/api/bookings/me",
    outputSchema: z.array(bookingDetailSchema),
  });
}

export async function fetchHostBookings(): Promise<BookingDetail[]> {
  return apiRequest({
    path: "/api/host/bookings",
    outputSchema: z.array(bookingDetailSchema),
  });
}

export async function cancelBooking(bookingId: number): Promise<BookingDetail> {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new ApiError({
      code: "VALIDATION_ERROR",
      message: "Invalid booking ID.",
      status: null,
      kind: "validation",
    });
  }
  return apiRequest({
    path: `/api/bookings/${bookingId}/cancel`,
    method: "POST",
    outputSchema: bookingDetailSchema,
  });
}
