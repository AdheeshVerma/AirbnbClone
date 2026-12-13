import Link from "next/link";
import { CalendarDays, MapPin, MessageSquare, Users } from "lucide-react";

import type { BookingDetail } from "@/features/bookings/schemas";
import { formatCurrencyCents, formatShortDate } from "@/lib/format";

interface TripCardProps {
  booking: BookingDetail;
  onCancel?: (bookingId: number) => void;
  onMessage?: (booking: BookingDetail) => void;
  cancelling?: boolean;
}

export function TripCard({ booking, onCancel, onMessage, cancelling = false }: TripCardProps) {
  const isConfirmed = booking.status === "confirmed";

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-surface-border bg-white shadow-sm sm:min-h-48 sm:flex-row">
      <Link
        href={`/listing/${booking.listing.id}`}
        className="h-44 w-full shrink-0 overflow-hidden bg-surface-soft sm:h-auto sm:w-64 sm:self-stretch"
      >
        <img
          src={booking.listing.image_url}
          alt={booking.listing.title}
          className="h-full w-full object-cover"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <Link
                href={`/listing/${booking.listing.id}`}
                className="text-lg font-semibold text-ink hover:underline"
              >
                {booking.listing.title}
              </Link>
              <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {booking.listing.location}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                isConfirmed
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-neutral-100 text-neutral-600"
              }`}
            >
              {booking.status}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-sm text-ink-muted">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {formatShortDate(booking.check_in)} – {formatShortDate(booking.check_out)} (
              {booking.nights} {booking.nights === 1 ? "night" : "nights"})
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4" aria-hidden="true" />
              {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-4">
          <div className="text-sm">
            <span className="text-ink-muted">Total: </span>
            <span className="font-bold text-ink">
              {formatCurrencyCents(booking.total_price_cents)}
            </span>
            <span className="ml-2 text-xs text-ink-muted">Ref #ST-{booking.id}</span>
          </div>

          <div className="flex items-center gap-2">
            {onMessage && (
              <button
                type="button"
                onClick={() => onMessage(booking)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:bg-surface-soft"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Message host
              </button>
            )}
            {isConfirmed && onCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() => onCancel(booking.id)}
                className="rounded-xl border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cancelling ? "Cancelling..." : "Cancel booking"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
