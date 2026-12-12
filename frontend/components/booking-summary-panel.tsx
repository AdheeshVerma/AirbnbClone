"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Flag, Tag } from "lucide-react";

import { createBooking } from "@/features/bookings/api";
import type { BookingDetail } from "@/features/bookings/schemas";
import type { ListingDetail } from "@/features/listings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { formatCurrencyCents, formatShortDate } from "@/lib/format";
import { useCurrentUser } from "@/lib/user-context";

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
  const { isAuthenticated, openAuthModal } = useCurrentUser();
  const today = useMemo(() => getTodayIso(), []);
  const [checkIn, setCheckIn] = useState(() => addDaysIso(today, 3));
  const [checkOut, setCheckOut] = useState(() => addDaysIso(today, 5));
  const [guests, setGuests] = useState(Math.min(1, listing.max_guests));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDetail | null>(null);

  const nights = diffNights(checkIn, checkOut);
  const estimatedSubtotal = nights * listing.price_per_night_cents;
  const estimatedServiceFee = Math.floor((estimatedSubtotal * SERVICE_FEE_BPS + 5000) / 10000);
  const estimatedTotal = estimatedSubtotal + listing.cleaning_fee_cents + estimatedServiceFee;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthModal("login", "guest");
      return;
    }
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
      <aside className="sticky top-24 space-y-4">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-sm">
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
              className="w-full rounded-full bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:opacity-95"
            >
              View my trips
            </Link>
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="w-full rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface-soft"
            >
              Book another stay
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="sticky top-24 space-y-4">
      {/* Prices include all fees pill matching airbnb.co.in */}
      <div className="flex items-center justify-center gap-2 rounded-xl border border-surface-border bg-white px-4 py-3 text-sm font-medium text-ink shadow-sm">
        <Tag className="h-4 w-4 fill-brand text-brand" aria-hidden="true" />
        <span>Prices include all fees</span>
      </div>

      {/* Main reservation card */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-[0_6px_16px_rgba(0,0,0,0.12)]">
        <div className="flex items-baseline gap-1.5">
          {nights > 0 ? (
            <>
              <span className="text-[22px] font-semibold text-ink underline decoration-neutral-400 underline-offset-4">
                {formatCurrencyCents(estimatedTotal)}
              </span>
              <span className="text-sm text-ink-muted">
                for {nights} {nights === 1 ? "night" : "nights"}
              </span>
            </>
          ) : (
            <>
              <span className="text-[22px] font-semibold text-ink">
                {formatCurrencyCents(listing.price_per_night_cents)}
              </span>
              <span className="text-sm text-ink-muted">night</span>
            </>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div className="overflow-hidden rounded-lg border border-neutral-400">
            <div className="grid grid-cols-2 divide-x divide-neutral-400 border-b border-neutral-400">
              <label className="block px-3 py-2">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-ink">
                  Check-in
                </span>
                <input
                  type="date"
                  min={today}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  required
                  className="mt-0.5 w-full bg-transparent text-xs font-medium text-ink focus:outline-none"
                />
              </label>
              <label className="block px-3 py-2">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-ink">
                  Checkout
                </span>
                <input
                  type="date"
                  min={checkIn || today}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  required
                  className="mt-0.5 w-full bg-transparent text-xs font-medium text-ink focus:outline-none"
                />
              </label>
            </div>
            <label className="block px-3 py-2">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-ink">
                Guests
              </span>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="mt-0.5 w-full bg-transparent text-sm font-normal text-ink focus:outline-none"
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
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || nights <= 0}
            className="w-full rounded-full bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Confirming..." : isAuthenticated ? "Reserve" : "Log in to reserve"}
          </button>

          <p className="text-center text-xs text-ink-muted">You won&apos;t be charged yet</p>
        </form>
      </div>

      {/* Report link */}
      <div className="flex justify-center pt-1">
        <button
          type="button"
          className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted underline underline-offset-2 transition hover:text-ink"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          Report this listing
        </button>
      </div>
    </aside>
  );
}
