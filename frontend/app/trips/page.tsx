"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { ReservationChatModal } from "@/components/reservation-chat-modal";
import { TripCard } from "@/components/trip-card";
import { cancelBooking, fetchMyBookings } from "@/features/bookings/api";
import type { BookingDetail } from "@/features/bookings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { useToast } from "@/lib/toast-context";
import { useCurrentUser } from "@/lib/user-context";

export default function TripsPage() {
  const { currentUser, isAuthenticated, isLoading: userLoading, openAuthModal } = useCurrentUser();
  const toast = useToast();
  const [bookings, setBookings] = useState<BookingDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [chatBooking, setChatBooking] = useState<BookingDetail | null>(null);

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
    if (!userLoading && isAuthenticated) {
      void loadBookings();
    } else if (!userLoading && !isAuthenticated) {
      setBookings([]);
      setLoading(false);
    }
  }, [userLoading, isAuthenticated, currentUser?.id, loadBookings]);

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    setError(null);
    try {
      const updated = await cancelBooking(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      toast.info(`Booking #ST-${updated.id} cancelled.`);
    } catch (err) {
      const msg = getUserFacingErrorMessage(err);
      setError(msg);
      toast.error(msg);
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
        <div className="space-y-4" role="status" aria-label="Loading trips">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col overflow-hidden rounded-2xl border border-surface-border sm:min-h-48 sm:flex-row"
            >
              <div className="skeleton h-44 w-full shrink-0 sm:h-auto sm:w-64 sm:self-stretch" />
              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="space-y-2.5">
                  <div className="skeleton h-5 w-1/3 rounded" />
                  <div className="skeleton h-3.5 w-1/4 rounded" />
                  <div className="skeleton h-3.5 w-1/2 rounded" />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-surface-border pt-4">
                  <div className="skeleton h-4 w-28 rounded" />
                  <div className="flex gap-2">
                    <div className="skeleton h-8 w-28 rounded-xl" />
                    <div className="skeleton h-8 w-28 rounded-xl" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : !isAuthenticated ? (
        <div className="rounded-2xl border border-surface-border bg-surface-soft p-12 text-center">
          <h2 className="text-lg font-semibold text-ink">Log in to view your trips</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Once you log in as a Guest or Host, your confirmed and past reservations will appear
            here.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("login", "guest")}
            className="mt-5 inline-block rounded-xl bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
          >
            Log in
          </button>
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
        <div className="animate-fade-in-up space-y-4">
          {bookings.map((booking) => (
            <TripCard
              key={booking.id}
              booking={booking}
              onCancel={handleCancel}
              onMessage={setChatBooking}
              cancelling={cancellingId === booking.id}
            />
          ))}
        </div>
      )}

      {chatBooking && (
        <ReservationChatModal
          booking={chatBooking}
          viewerRole="guest"
          viewerName={currentUser?.name ?? "Guest"}
          onClose={() => setChatBooking(null)}
        />
      )}
    </div>
  );
}
