"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { TripCard } from "@/components/trip-card";
import { cancelBooking, fetchMyBookings } from "@/features/bookings/api";
import type { BookingDetail } from "@/features/bookings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { useCurrentUser } from "@/lib/user-context";

export default function TripsPage() {
  const { currentUser, isLoading: userLoading } = useCurrentUser();
  const [bookings, setBookings] = useState<BookingDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchMyBookings();
      setBookings(list);
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userLoading) {
      void loadBookings();
    }
  }, [userLoading, currentUser?.id, loadBookings]);

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    setError(null);
    try {
      const updated = await cancelBooking(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Your trips</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {currentUser
            ? `Viewing bookings for ${currentUser.name} (${currentUser.email}).`
            : "Manage your upcoming and past reservations."}
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading || userLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="h-44 animate-pulse rounded-2xl bg-surface-soft" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface-soft p-12 text-center">
          <h2 className="text-lg font-semibold text-ink">No trips booked yet</h2>
          <p className="mt-1 text-sm text-ink-muted">
            When you reserve a stay, it will appear right here.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Start exploring
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <TripCard
              key={booking.id}
              booking={booking}
              onCancel={handleCancel}
              cancelling={cancellingId === booking.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
