"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Star,
  Trophy,
} from "lucide-react";

import { createBooking } from "@/features/bookings/api";
import type { BookingDetail } from "@/features/bookings/schemas";
import { fetchListingById } from "@/features/listings/api";
import type { ListingDetail } from "@/features/listings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { formatCurrencyCents, formatShortDate } from "@/lib/format";
import { useToast } from "@/lib/toast-context";
import { useCurrentUser } from "@/lib/user-context";

const SERVICE_FEE_BPS = 1200;

type PaymentMethod = "card" | "upi" | "netbanking";

function diffNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, isAuthenticated, openAuthModal } = useCurrentUser();
  const toast = useToast();

  const listingId = Number(searchParams.get("listingId"));
  const checkIn = searchParams.get("checkIn") ?? "";
  const checkOut = searchParams.get("checkOut") ?? "";
  const initialGuests = Math.max(1, Number(searchParams.get("guests") ?? "1") || 1);

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [guests, setGuests] = useState(initialGuests);
  const [editingGuests, setEditingGuests] = useState(false);

  // Step state: 2 (payment method) opens automatically once logged in
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvv, setCardCvv] = useState("123");
  const [upiId, setUpiId] = useState("guest@upi");
  const [bankName, setBankName] = useState("State Bank of India");
  const [paymentSaved, setPaymentSaved] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [processing, setProcessing] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDetail | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!Number.isInteger(listingId) || listingId <= 0 || !checkIn || !checkOut) {
        if (active) {
          setLoadError("Missing reservation details. Please select dates on a listing first.");
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setLoadError(null);
      try {
        const detail = await fetchListingById(listingId);
        if (active) {
          setListing(detail);
          setGuests((prev) => Math.min(prev, detail.max_guests));
        }
      } catch (err) {
        if (active) setLoadError(getUserFacingErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [listingId, checkIn, checkOut]);

  const nights = useMemo(() => diffNights(checkIn, checkOut), [checkIn, checkOut]);
  const estimatedSubtotal = listing ? nights * listing.price_per_night_cents : 0;
  const estimatedServiceFee = Math.floor((estimatedSubtotal * SERVICE_FEE_BPS + 5000) / 10000);
  const estimatedTotal = listing
    ? estimatedSubtotal + listing.cleaning_fee_cents + estimatedServiceFee
    : 0;

  const paymentSummaryLabel =
    paymentMethod === "card"
      ? `Card ending in ${cardNumber.replace(/\D/g, "").slice(-4) || "4242"}`
      : paymentMethod === "upi"
        ? `UPI · ${upiId.trim() || "guest@upi"}`
        : `Net Banking · ${bankName}`;

  const handleSavePayment = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPaymentError(null);

    if (paymentMethod === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      if (digits.length < 12) {
        setPaymentError("Enter a valid demo card number (at least 12 digits).");
        return;
      }
      if (!cardExpiry.trim() || cardCvv.replace(/\D/g, "").length < 3) {
        setPaymentError("Enter a valid expiry date and 3-digit CVV.");
        return;
      }
    } else if (paymentMethod === "upi" && !upiId.includes("@")) {
      setPaymentError("Enter a valid demo UPI ID (for example, guest@upi).");
      return;
    }

    setPaymentSaved(true);
  };

  const handleConfirmAndPay = async () => {
    if (!isAuthenticated) {
      openAuthModal("login", "guest");
      return;
    }
    if (!listing || !paymentSaved || nights <= 0) return;

    setBookingError(null);
    setProcessing(true);

    try {
      // Simulate brief mock payment gateway verification before persisting booking
      await new Promise((resolve) => setTimeout(resolve, 650));
      const booking = await createBooking({
        listing_id: listing.id,
        check_in: checkIn,
        check_out: checkOut,
        guests,
      });
      setConfirmedBooking(booking);
      toast.success(`Reservation #ST-${booking.id} confirmed!`);
    } catch (err) {
      const msg = getUserFacingErrorMessage(err);
      setBookingError(msg);
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1060px] animate-pulse space-y-6 py-6">
        <div className="h-9 w-64 rounded bg-surface-soft" />
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-4">
            <div className="h-24 rounded-2xl bg-surface-soft" />
            <div className="h-24 rounded-2xl bg-surface-soft" />
            <div className="h-24 rounded-2xl bg-surface-soft" />
          </div>
          <div className="h-96 rounded-2xl bg-surface-soft" />
        </div>
      </div>
    );
  }

  if (loadError || !listing || nights <= 0) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-surface-border bg-surface-soft p-10 text-center">
        <h1 className="text-xl font-semibold text-ink">Unable to start checkout</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {loadError ?? "Please select valid check-in and check-out dates."}
        </p>
        <Link
          href={listing ? `/listing/${listing.id}` : "/"}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {listing ? "Back to listing" : "Explore stays"}
        </Link>
      </div>
    );
  }

  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="space-y-6 rounded-3xl border border-emerald-200 bg-white p-8 shadow-lg">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            <div>
              <h1 className="text-2xl font-bold text-ink">Reservation confirmed!</h1>
              <p className="text-sm text-ink-muted">
                Mock payment succeeded · Confirmation #ST-{confirmedBooking.id}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-surface-border bg-surface-soft p-4">
            <img
              src={listing.image_url}
              alt={listing.title}
              className="h-20 w-24 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{listing.title}</p>
              <p className="text-xs text-ink-muted">{listing.location}</p>
              <p className="mt-1 text-xs font-medium text-ink">
                {formatShortDate(confirmedBooking.check_in)} –{" "}
                {formatShortDate(confirmedBooking.check_out)} · {confirmedBooking.guests}{" "}
                {confirmedBooking.guests === 1 ? "guest" : "guests"}
              </p>
            </div>
          </div>

          <dl className="space-y-2 border-t border-surface-border pt-4 text-sm">
            <div className="flex justify-between text-ink-muted">
              <dt>Payment method</dt>
              <dd className="font-medium text-ink">{paymentSummaryLabel} (mock)</dd>
            </div>
            <div className="flex justify-between text-base font-bold text-ink">
              <dt>Total paid (INR)</dt>
              <dd>{formatCurrencyCents(confirmedBooking.total_price_cents)}</dd>
            </div>
          </dl>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Link
              href="/trips"
              className="flex-1 rounded-full bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-5 py-3 text-center text-sm font-semibold text-white transition hover:opacity-95"
            >
              View my trips
            </Link>
            <Link
              href="/"
              className="flex-1 rounded-full border border-neutral-300 px-5 py-3 text-center text-sm font-semibold text-ink transition hover:bg-surface-soft"
            >
              Explore more stays
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1060px] pb-16 pt-2">
      {/* Page header matching airbnb.co.in Confirm and pay */}
      <div className="mb-8 flex items-center gap-4">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-soft text-ink transition hover:bg-neutral-200"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-[28px] font-semibold tracking-tight text-ink">Confirm and pay</h1>
      </div>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        {/* Left column: 3 Airbnb checkout step cards */}
        <div className="space-y-4">
          {/* Step 1: Log in or sign up */}
          <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="flex items-center gap-2 text-[17px] font-semibold text-ink">
                  <span>1. Log in or sign up</span>
                  {isAuthenticated && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  )}
                </h2>
                {isAuthenticated && currentUser && (
                  <p className="text-sm text-ink-muted">
                    Logged in as <span className="font-medium text-ink">{currentUser.name}</span> (
                    {currentUser.email})
                  </p>
                )}
              </div>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => openAuthModal("login", "guest")}
                  className="rounded-lg bg-surface-soft px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-neutral-200"
                >
                  Switch
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal("login", "guest")}
                  className="rounded-xl bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-7 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
                >
                  Continue
                </button>
              )}
            </div>
          </section>

          {/* Step 2: Add a payment method (mock gateway) */}
          <section
            className={`rounded-2xl border border-neutral-200 bg-white p-6 transition ${
              isAuthenticated ? "shadow-sm" : "opacity-75"
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-[17px] font-semibold text-ink">
                  <span>2. Add a payment method</span>
                  {paymentSaved && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  )}
                </h2>
                {paymentSaved && (
                  <p className="mt-1 text-sm text-ink-muted">{paymentSummaryLabel} (mocked)</p>
                )}
              </div>
              {paymentSaved && (
                <button
                  type="button"
                  onClick={() => setPaymentSaved(false)}
                  className="rounded-lg bg-surface-soft px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-neutral-200"
                >
                  Edit
                </button>
              )}
            </div>

            {isAuthenticated && !paymentSaved && (
              <form onSubmit={handleSavePayment} className="mt-5 space-y-4">
                <p className="flex items-center gap-1.5 rounded-xl bg-surface-soft px-3 py-2 text-xs text-ink-muted">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-ink" aria-hidden="true" />
                  Mock payment gateway — no real payment details are stored or charged.
                </p>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "card" as const, label: "Card", icon: CreditCard },
                    { id: "upi" as const, label: "UPI", icon: Smartphone },
                    { id: "netbanking" as const, label: "Net Banking", icon: Building2 },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(id);
                        setPaymentError(null);
                      }}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                        paymentMethod === id
                          ? "border-ink bg-surface-soft text-ink"
                          : "border-neutral-300 text-ink-muted hover:border-ink hover:text-ink"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>

                {paymentMethod === "card" && (
                  <div className="overflow-hidden rounded-xl border border-neutral-400">
                    <label className="block border-b border-neutral-300 px-3.5 py-2.5">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                        Card number (mock)
                      </span>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 4242 4242 4242"
                        className="mt-0.5 w-full bg-transparent text-sm text-ink focus:outline-none"
                      />
                    </label>
                    <div className="grid grid-cols-2 divide-x divide-neutral-300">
                      <label className="block px-3.5 py-2.5">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                          Expiry
                        </span>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="MM/YY"
                          className="mt-0.5 w-full bg-transparent text-sm text-ink focus:outline-none"
                        />
                      </label>
                      <label className="block px-3.5 py-2.5">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                          CVV
                        </span>
                        <input
                          type="text"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          placeholder="123"
                          className="mt-0.5 w-full bg-transparent text-sm text-ink focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {paymentMethod === "upi" && (
                  <label className="block rounded-xl border border-neutral-400 px-3.5 py-2.5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                      UPI ID (mock)
                    </span>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="guest@upi"
                      className="mt-0.5 w-full bg-transparent text-sm text-ink focus:outline-none"
                    />
                  </label>
                )}

                {paymentMethod === "netbanking" && (
                  <label className="block rounded-xl border border-neutral-400 px-3.5 py-2.5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                      Select bank (mock)
                    </span>
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="mt-0.5 w-full bg-transparent text-sm text-ink focus:outline-none"
                    >
                      <option>State Bank of India</option>
                      <option>HDFC Bank</option>
                      <option>ICICI Bank</option>
                      <option>Axis Bank</option>
                    </select>
                  </label>
                )}

                {paymentError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {paymentError}
                  </p>
                )}

                <button
                  type="submit"
                  className="rounded-xl bg-ink px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                >
                  Save &amp; continue
                </button>
              </form>
            )}
          </section>

          {/* Step 3: Proceed to payment */}
          <section
            className={`rounded-2xl border border-neutral-200 bg-white p-6 transition ${
              isAuthenticated && paymentSaved ? "shadow-sm" : "opacity-75"
            }`}
          >
            <h2 className="text-[17px] font-semibold text-ink">3. Proceed to payment</h2>

            {isAuthenticated && paymentSaved && (
              <div className="mt-4 space-y-4">
                <p className="text-xs leading-relaxed text-ink-muted">
                  By selecting the button below, you confirm the house rules and acknowledge this is
                  a mocked checkout flow. The final booking total is calculated by the backend.
                </p>

                {bookingError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {bookingError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={processing}
                  onClick={() => void handleConfirmAndPay()}
                  className="w-full rounded-xl bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {processing
                    ? "Processing mock payment..."
                    : `Confirm and pay · ${formatCurrencyCents(estimatedTotal)}`}
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right column: Sticky summary card matching airbnb.co.in screenshot */}
        <aside className="sticky top-24 h-fit rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          {/* Listing preview */}
          <div className="flex gap-4 border-b border-surface-border pb-5">
            <img
              src={listing.image_url}
              alt={listing.title}
              className="h-24 w-24 shrink-0 rounded-xl object-cover"
            />
            <div className="flex min-w-0 flex-col justify-center">
              <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink">
                {listing.title}
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-ink">
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3 w-3 fill-ink text-ink" aria-hidden="true" />
                  {listing.review_count > 0
                    ? `${listing.rating.toFixed(2)} (${listing.review_count})`
                    : "New"}
                </span>
                {listing.review_count > 0 && listing.rating >= 4.9 && (
                  <span className="inline-flex items-center gap-1 text-ink-muted">
                    <Trophy className="h-3 w-3 text-ink" aria-hidden="true" />
                    Guest favourite
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Free cancellation */}
          <div className="border-b border-surface-border py-4">
            <p className="text-sm font-semibold text-ink">Free cancellation</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
              Cancel before 2:00 pm prior to check-in for a full refund.{" "}
              <span className="font-semibold text-ink underline underline-offset-2">
                Full policy
              </span>
            </p>
          </div>

          {/* Dates */}
          <div className="flex items-center justify-between gap-4 border-b border-surface-border py-4">
            <div>
              <p className="text-sm font-semibold text-ink">Dates</p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {formatShortDate(checkIn)} – {formatShortDate(checkOut)}
              </p>
            </div>
            <Link
              href={`/listing/${listing.id}`}
              className="rounded-lg bg-surface-soft px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-neutral-200"
            >
              Change
            </Link>
          </div>

          {/* Guests */}
          <div className="border-b border-surface-border py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-ink">Guests</p>
                <p className="mt-0.5 text-sm text-ink-muted">
                  {guests} {guests === 1 ? "adult" : "adults"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingGuests((prev) => !prev)}
                className="rounded-lg bg-surface-soft px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-neutral-200"
              >
                {editingGuests ? "Done" : "Change"}
              </button>
            </div>
            {editingGuests && (
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="mt-3 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
              >
                {Array.from({ length: listing.max_guests }, (_, idx) => idx + 1).map((count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? "adult" : "adults"}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Price details */}
          <div className="space-y-2.5 border-b border-surface-border py-4 text-sm">
            <p className="font-semibold text-ink">Price details</p>
            <div className="flex justify-between text-ink-muted">
              <span>
                {nights} {nights === 1 ? "night" : "nights"} ×{" "}
                {formatCurrencyCents(listing.price_per_night_cents)}
              </span>
              <span>{formatCurrencyCents(estimatedSubtotal)}</span>
            </div>
            {listing.cleaning_fee_cents > 0 && (
              <div className="flex justify-between text-ink-muted">
                <span>Cleaning fee</span>
                <span>{formatCurrencyCents(listing.cleaning_fee_cents)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-muted">
              <span>Service fee &amp; taxes (12%)</span>
              <span>{formatCurrencyCents(estimatedServiceFee)}</span>
            </div>
          </div>

          {/* Total */}
          <div className="pt-4">
            <div className="flex items-center justify-between text-sm font-bold text-ink">
              <span>
                Total <span className="underline underline-offset-2">INR</span>
              </span>
              <span>{formatCurrencyCents(estimatedTotal)}</span>
            </div>
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              Server calculates final total at confirmation
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-ink-muted">Loading checkout...</div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
