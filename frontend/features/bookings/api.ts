import { apiRequest } from "@/lib/api-client";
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
