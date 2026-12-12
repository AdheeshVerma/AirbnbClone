"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Star } from "lucide-react";

import { createBooking } from "@/features/bookings/api";
import type { BookingDetail } from "@/features/bookings/schemas";
import type { ListingDetail } from "@/features/listings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { formatCurrencyCents, formatShortDate } from "@/lib/format";

const SERVICE_FEE_BPS = 1200;

interface BookingSummaryPanelProps {
  listing: ListingDetail;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function diffNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}

export function BookingSummaryPanel({ listing }: BookingSummaryPanelProps) {
  const today = useMemo(() => getTodayIso(), []);
  const [checkIn, setCheckIn] = useState(() => addDaysIso(today, 3));
  const [checkOut, setCheckOut] = useState(() => addDaysIso(today, 6));
  const [guests, setGuests] = useState(Math.min(2, listing.max_guests));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDetail | null>(null);

  const nights = diffNights(checkIn, checkOut);
  const estimatedSubtotal = nights * listing.price_per_night_cents;
  const estimatedServiceFee = Math.floor((estimatedSubtotal * SERVICE_FEE_BPS + 5000) / 10000);
  const estimatedTotal = estimatedSubtotal + listing.cleaning_fee_cents + estimatedServiceFee;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const booking = await createBooking({
        listing_id: listing.id,
        check_in: checkIn,
        check_out: checkOut,
        guests,
      });
      setConfirmedBooking(booking);
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <aside className="sticky top-24 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-sm">
        <div className="flex items-center gap-2 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          <h2 className="text-lg font-bold">Booking confirmed!</h2>
        </div>

        <dl className="mt-4 space-y-2 text-sm text-ink">
          <div className="flex justify-between">
            <dt className="text-ink-muted">Confirmation #</dt>
            <dd className="font-semibold">ST-{confirmedBooking.id}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">Dates</dt>
            <dd className="font-medium">
              {formatShortDate(confirmedBooking.check_in)} –{" "}
              {formatShortDate(confirmedBooking.check_out)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">Guests</dt>
            <dd className="font-medium">{confirmedBooking.guests}</dd>
          </div>
          <div className="flex justify-between border-t border-emerald-200 pt-2">
            <dt className="font-semibold">Total paid</dt>
            <dd className="font-bold">
              {formatCurrencyCents(confirmedBooking.total_price_cents)}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-col gap-2">
          <Link
            href="/trips"
            className="w-full rounded-xl bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            View my trips
          </Link>
          <button
            type="button"
            onClick={() => setConfirmedBooking(null)}
            className="w-full rounded-xl border border-surface-border bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface-soft"
          >
            Book another stay
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="sticky top-24 rounded-2xl border border-surface-border bg-white p-6 shadow-lg">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xl font-bold text-ink">
          {formatCurrencyCents(listing.price_per_night_cents)}
          <span className="text-sm font-normal text-ink-muted"> / night</span>
        </p>
        <span className="flex items-center gap-1 text-xs font-medium text-ink">
          <Star className="h-3.5 w-3.5 fill-ink text-ink" aria-hidden="true" />
          {listing.rating.toFixed(2)} ({listing.review_count})
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="overflow-hidden rounded-xl border border-surface-border">
          <div className="grid grid-cols-2 divide-x divide-surface-border border-b border-surface-border">
            <label className="block p-2.5">
              <span className="block text-[10px] font-bold uppercase tracking-wide text-ink">
                Check-in
              </span>
              <input
                type="date"
                min={today}
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
                className="mt-0.5 w-full bg-transparent text-xs font-medium text-ink focus:outline-none sm:text-sm"
              />
            </label>
            <label className="block p-2.5">
              <span className="block text-[10px] font-bold uppercase tracking-wide text-ink">
                Check-out
              </span>
              <input
                type="date"
                min={checkIn || today}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
                className="mt-0.5 w-full bg-transparent text-xs font-medium text-ink focus:outline-none sm:text-sm"
              />
            </label>
          </div>
          <label className="block p-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wide text-ink">
              Guests
            </span>
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="mt-0.5 w-full bg-transparent text-sm font-medium text-ink focus:outline-none"
            >
              {Array.from({ length: listing.max_guests }, (_, idx) => idx + 1).map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? "guest" : "guests"}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || nights <= 0}
          className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Confirming..." : "Reserve"}
        </button>

        <p className="text-center text-xs text-ink-muted">
          You will not be charged in this demo. Final total is calculated by the server.
        </p>

        {nights > 0 && (
          <div className="space-y-2 border-t border-surface-border pt-4 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>
                {formatCurrencyCents(listing.price_per_night_cents)} × {nights}{" "}
                {nights === 1 ? "night" : "nights"}
              </span>
              <span>{formatCurrencyCents(estimatedSubtotal)}</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Cleaning fee</span>
              <span>{formatCurrencyCents(listing.cleaning_fee_cents)}</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Service fee (12%)</span>
              <span>{formatCurrencyCents(estimatedServiceFee)}</span>
            </div>
            <div className="flex justify-between border-t border-surface-border pt-2 font-bold text-ink">
              <span>Estimated total</span>
              <span>{formatCurrencyCents(estimatedTotal)}</span>
            </div>
          </div>
        )}
      </form>
    </aside>
  );
}
