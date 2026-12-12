"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronLeft, ChevronRight, Flag, Tag, X } from "lucide-react";

import { createBooking } from "@/features/bookings/api";
import type { BookingDetail } from "@/features/bookings/schemas";
import type { ListingDetail } from "@/features/listings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { formatCurrencyCents, formatShortDate } from "@/lib/format";
import { useCurrentUser } from "@/lib/user-context";

const SERVICE_FEE_BPS = 1200;
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"] as const;

interface BookingSummaryPanelProps {
  listing: ListingDetail;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function formatUsSlashDate(isoDate: string): string {
  if (!isoDate) return "Add date";
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${month}/${day}/${year}`;
}

function diffNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}

function MonthGrid({
  year,
  monthIndex,
  todayIso,
  checkIn,
  checkOut,
  onSelectDate,
}: {
  year: number;
  monthIndex: number;
  todayIso: string;
  checkIn: string;
  checkOut: string;
  onSelectDate: (iso: string) => void;
}) {
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthIndex, 1)));

  const firstDayOfWeek = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="min-w-[240px] flex-1">
      <h4 className="mb-4 text-center text-sm font-semibold text-ink">{monthLabel}</h4>
      <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-medium text-ink-muted">
        {WEEKDAYS.map((day, idx) => (
          <span key={`${day}-${idx}`}>{day}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {cells.map((day, idx) => {
          if (day === null) return <span key={`empty-${idx}`} />;
          const iso = toIsoDate(year, monthIndex, day);
          const isPast = iso < todayIso;
          const isStart = iso === checkIn;
          const isEnd = iso === checkOut;
          const isInRange = Boolean(checkIn && checkOut && iso > checkIn && iso < checkOut);

          return (
            <button
              key={iso}
              type="button"
              disabled={isPast}
              onClick={() => onSelectDate(iso)}
              className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full font-medium transition ${
                isPast
                  ? "cursor-not-allowed text-neutral-300"
                  : isStart || isEnd
                    ? "bg-ink font-semibold text-white"
                    : isInRange
                      ? "bg-surface-soft text-ink"
                      : "text-ink hover:border hover:border-ink"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function BookingSummaryPanel({ listing }: BookingSummaryPanelProps) {
  const { isAuthenticated, openAuthModal } = useCurrentUser();
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => getTodayIso(), []);

  const [checkIn, setCheckIn] = useState(() => addDaysIso(todayIso, 3));
  const [checkOut, setCheckOut] = useState(() => addDaysIso(todayIso, 5));
  const [guests, setGuests] = useState(Math.min(1, listing.max_guests));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [baseMonthOffset, setBaseMonthOffset] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDetail | null>(null);

  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setCalendarOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const leftDate = useMemo(
    () => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + baseMonthOffset, 1)),
    [today, baseMonthOffset],
  );
  const rightDate = useMemo(
    () => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + baseMonthOffset + 1, 1)),
    [today, baseMonthOffset],
  );

  const nights = diffNights(checkIn, checkOut);
  const estimatedSubtotal = nights * listing.price_per_night_cents;
  const estimatedServiceFee = Math.floor((estimatedSubtotal * SERVICE_FEE_BPS + 5000) / 10000);
  const estimatedTotal = estimatedSubtotal + listing.cleaning_fee_cents + estimatedServiceFee;

  const handleSelectDate = (iso: string) => {
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(iso);
      setCheckOut("");
    } else if (iso <= checkIn) {
      setCheckIn(iso);
      setCheckOut("");
    } else {
      setCheckOut(iso);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthModal("login", "guest");
      return;
    }
    if (!checkIn || !checkOut || nights <= 0) {
      setCalendarOpen(true);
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
      {/* Prices include all fees pill */}
      <div className="flex items-center justify-center gap-2 rounded-xl border border-surface-border bg-white px-4 py-3 text-sm font-medium text-ink shadow-sm">
        <Tag className="h-4 w-4 fill-brand text-brand" aria-hidden="true" />
        <span>Prices include all fees</span>
      </div>

      {/* Main reservation card */}
      <div
        ref={popoverRef}
        className="relative rounded-xl border border-neutral-200 bg-white p-6 shadow-[0_6px_16px_rgba(0,0,0,0.12)]"
      >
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
              <button
                type="button"
                onClick={() => setCalendarOpen(true)}
                className="block px-3 py-2.5 text-left transition hover:bg-surface-soft"
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-ink">
                  Check-in
                </span>
                <span
                  className={`mt-0.5 block text-xs ${
                    checkIn ? "font-medium text-ink" : "text-ink-muted"
                  }`}
                >
                  {formatUsSlashDate(checkIn)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setCalendarOpen(true)}
                className="block px-3 py-2.5 text-left transition hover:bg-surface-soft"
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-ink">
                  Checkout
                </span>
                <span
                  className={`mt-0.5 block text-xs ${
                    checkOut ? "font-medium text-ink" : "text-ink-muted"
                  }`}
                >
                  {formatUsSlashDate(checkOut)}
                </span>
              </button>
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
            disabled={submitting}
            className="w-full rounded-full bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? "Confirming..."
              : isAuthenticated
                ? nights > 0
                  ? "Reserve"
                  : "Check availability"
                : "Log in to reserve"}
          </button>

          <p className="text-center text-xs text-ink-muted">You won&apos;t be charged yet</p>
        </form>

        {/* Airbnb-style dual-month calendar popover */}
        {calendarOpen && (
          <div className="fixed inset-x-4 top-20 z-50 mx-auto max-w-[660px] rounded-2xl border border-neutral-200 bg-white p-6 shadow-[0_12px_36px_rgba(0,0,0,0.2)] md:absolute md:inset-x-auto md:right-0 md:top-16 md:w-[660px]">
            {/* Top summary & check-in/checkout pills */}
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="text-[20px] font-semibold text-ink">
                  {nights > 0 ? `${nights} ${nights === 1 ? "night" : "nights"}` : "Select dates"}
                </h3>
                <p className="text-xs text-ink-muted">
                  {checkIn && checkOut
                    ? `${formatShortDate(checkIn)} – ${formatShortDate(checkOut)}`
                    : "Add your travel dates for exact pricing"}
                </p>
              </div>

              <div className="flex overflow-hidden rounded-lg border border-neutral-400">
                <div className="flex items-center gap-2 border-r border-neutral-400 px-3 py-1.5">
                  <div>
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-ink">
                      Check-in
                    </span>
                    <span className="text-xs font-medium text-ink">
                      {formatUsSlashDate(checkIn)}
                    </span>
                  </div>
                  {checkIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setCheckIn("");
                        setCheckOut("");
                      }}
                      aria-label="Clear check-in"
                      className="rounded-full p-0.5 text-ink-muted hover:bg-surface-soft hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5">
                  <div>
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-ink">
                      Checkout
                    </span>
                    <span className="text-xs font-medium text-ink">
                      {formatUsSlashDate(checkOut)}
                    </span>
                  </div>
                  {checkOut && (
                    <button
                      type="button"
                      onClick={() => setCheckOut("")}
                      aria-label="Clear checkout"
                      className="rounded-full p-0.5 text-ink-muted hover:bg-surface-soft hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Dual month grids */}
            <div className="relative flex flex-col gap-6 sm:flex-row sm:gap-8">
              <button
                type="button"
                disabled={baseMonthOffset === 0}
                onClick={() => setBaseMonthOffset((prev) => Math.max(0, prev - 1))}
                aria-label="Previous month"
                className="absolute left-0 top-0 rounded-full p-1.5 text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setBaseMonthOffset((prev) => prev + 1)}
                aria-label="Next month"
                className="absolute right-0 top-0 rounded-full p-1.5 text-ink transition hover:bg-surface-soft"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <MonthGrid
                year={leftDate.getUTCFullYear()}
                monthIndex={leftDate.getUTCMonth()}
                todayIso={todayIso}
                checkIn={checkIn}
                checkOut={checkOut}
                onSelectDate={handleSelectDate}
              />
              <div className="hidden sm:block sm:flex-1">
                <MonthGrid
                  year={rightDate.getUTCFullYear()}
                  monthIndex={rightDate.getUTCMonth()}
                  todayIso={todayIso}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  onSelectDate={handleSelectDate}
                />
              </div>
            </div>

            {/* Footer actions */}
            <div className="mt-5 flex items-center justify-end gap-4 border-t border-surface-border pt-4">
              <button
                type="button"
                onClick={() => {
                  setCheckIn("");
                  setCheckOut("");
                }}
                className="text-xs font-semibold text-ink underline underline-offset-2 hover:opacity-75"
              >
                Clear dates
              </button>
              <button
                type="button"
                onClick={() => setCalendarOpen(false)}
                className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        )}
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
