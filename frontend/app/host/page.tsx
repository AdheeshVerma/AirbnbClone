"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, MessageSquare, Pencil, Plus, Trash2, Users } from "lucide-react";

import { ListingForm } from "@/components/listing-form";
import { ReservationChatModal } from "@/components/reservation-chat-modal";
import { fetchHostBookings } from "@/features/bookings/api";
import type { BookingDetail } from "@/features/bookings/schemas";
import {
  createListing,
  deleteListing,
  fetchHostListings,
  fetchListingById,
  updateListing,
} from "@/features/listings/api";
import type { ListingDetail, ListingFormInput, ListingSummary } from "@/features/listings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { formatCurrencyCents, formatShortDate } from "@/lib/format";
import { useCurrentUser } from "@/lib/user-context";

type ActiveTab = "listings" | "bookings";

export default function HostDashboardPage() {
  const { currentUser, isAuthenticated, isLoading: userLoading, openAuthModal } = useCurrentUser();
  const [tab, setTab] = useState<ActiveTab>("listings");
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [bookings, setBookings] = useState<BookingDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingListing, setEditingListing] = useState<ListingDetail | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [chatBooking, setChatBooking] = useState<BookingDetail | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [hostListings, hostBookings] = await Promise.all([
        fetchHostListings(),
        fetchHostBookings(),
      ]);
      setListings(hostListings);
      setBookings(hostBookings);
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userLoading && isAuthenticated) {
      void loadData();
    } else if (!userLoading && !isAuthenticated) {
      setListings([]);
      setBookings([]);
      setLoading(false);
    }
  }, [userLoading, isAuthenticated, currentUser?.id, loadData]);

  const handleCreate = async (values: ListingFormInput) => {
    await createListing(values);
    setShowCreateForm(false);
    await loadData();
  };

  const handleStartEdit = async (listingId: number) => {
    setBusyId(listingId);
    setError(null);
    try {
      const detail = await fetchListingById(listingId);
      setEditingListing(detail);
      setShowCreateForm(false);
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdate = async (values: ListingFormInput) => {
    if (!editingListing) return;
    await updateListing(editingListing.id, values);
    setEditingListing(null);
    await loadData();
  };

  const handleDelete = async (listingId: number) => {
    setBusyId(listingId);
    setError(null);
    try {
      await deleteListing(listingId);
      setListings((prev) => prev.filter((item) => item.id !== listingId));
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Host dashboard
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {currentUser
              ? `Managing stays as ${currentUser.name} (${currentUser.email}).`
              : "Create, edit, and track your hosted properties."}
          </p>
        </div>

        {isAuthenticated && (
          <button
            type="button"
            onClick={() => {
              setEditingListing(null);
              setShowCreateForm((prev) => !prev);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New listing
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showCreateForm && (
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-ink">Create a new listing</h2>
          <ListingForm
            onSubmit={handleCreate}
            onCancel={() => setShowCreateForm(false)}
            submitLabel="Publish listing"
          />
        </div>
      )}

      {editingListing && (
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-ink">Edit: {editingListing.title}</h2>
          <ListingForm
            initialListing={editingListing}
            onSubmit={handleUpdate}
            onCancel={() => setEditingListing(null)}
            submitLabel="Save changes"
          />
        </div>
      )}

      <div className="flex gap-2 border-b border-surface-border">
        <button
          type="button"
          onClick={() => setTab("listings")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === "listings"
              ? "border-ink text-ink"
              : "border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          My listings ({listings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("bookings")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === "bookings"
              ? "border-ink text-ink"
              : "border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          Reservations ({bookings.length})
        </button>
      </div>

      {!userLoading && !isAuthenticated ? (
        <div className="rounded-2xl border border-surface-border bg-surface-soft p-12 text-center">
          <h2 className="text-lg font-semibold text-ink">Log in as a Host to manage listings</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Sign in with one of the seeded Host accounts to publish homes and view guest
            reservations.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("login", "host")}
            className="mt-5 inline-block rounded-xl bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
          >
            Log in as Host
          </button>
        </div>
      ) : loading || userLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2" role="status" aria-label="Loading host dashboard">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col overflow-hidden rounded-2xl border border-surface-border sm:h-36 sm:flex-row"
            >
              <div className="skeleton h-44 w-full shrink-0 sm:h-full sm:w-48" />
              <div className="flex flex-1 flex-col justify-between p-4">
                <div className="space-y-2">
                  <div className="skeleton h-4 w-2/3 rounded" />
                  <div className="skeleton h-3 w-1/2 rounded" />
                  <div className="skeleton h-3.5 w-1/3 rounded" />
                </div>
                <div className="flex gap-2">
                  <div className="skeleton h-7 w-16 rounded-lg" />
                  <div className="skeleton h-7 w-20 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : tab === "listings" ? (
        listings.length === 0 ? (
          <div className="rounded-2xl border border-surface-border bg-surface-soft p-12 text-center">
            <h2 className="text-lg font-semibold text-ink">No listings yet</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Switch to a seeded host account in the header or publish your first stay.
            </p>
          </div>
        ) : (
          <div className="animate-fade-in-up grid grid-cols-1 gap-4 md:grid-cols-2">
            {listings.map((listing) => (
              <article
                key={listing.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-surface-border bg-white shadow-sm sm:h-36 sm:flex-row"
              >
                <Link
                  href={`/listing/${listing.id}`}
                  className="h-44 w-full shrink-0 overflow-hidden bg-surface-soft sm:h-full sm:w-48"
                >
                  <img
                    src={listing.image_url}
                    alt={listing.title}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                  <div className="min-w-0">
                    <Link
                      href={`/listing/${listing.id}`}
                      className="block truncate font-semibold text-ink hover:underline"
                    >
                      {listing.title}
                    </Link>
                    <p className="truncate text-xs text-ink-muted">{listing.location}</p>
                    <p className="mt-1.5 text-sm font-semibold text-ink">
                      {formatCurrencyCents(listing.price_per_night_cents)}
                      <span className="font-normal text-ink-muted"> / night</span>
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === listing.id}
                      onClick={() => void handleStartEdit(listing.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-surface-border px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-soft disabled:opacity-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === listing.id}
                      onClick={() => void handleDelete(listing.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface-soft p-12 text-center">
          <h2 className="text-lg font-semibold text-ink">No guest reservations yet</h2>
          <p className="mt-1 text-sm text-ink-muted">
            When guests book your stays, their reservation details will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-surface-border bg-white p-4 shadow-sm"
            >
              <div className="space-y-1">
                <p className="font-semibold text-ink">{booking.listing.title}</p>
                <p className="text-xs text-ink-muted">
                  Guest: <span className="font-medium text-ink">{booking.guest.name}</span> (
                  {booking.guest.email})
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatShortDate(booking.check_in)} – {formatShortDate(booking.check_out)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {booking.guests} guests
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="text-right">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      booking.status === "confirmed"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-neutral-100 text-neutral-600"
                    }`}
                  >
                    {booking.status}
                  </span>
                  <p className="mt-1 text-sm font-bold text-ink">
                    {formatCurrencyCents(booking.total_price_cents)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChatBooking(booking)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-surface-soft"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  Message guest
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {chatBooking && (
        <ReservationChatModal
          booking={chatBooking}
          viewerRole="host"
          viewerName={currentUser?.name ?? "Host"}
          onClose={() => setChatBooking(null)}
        />
      )}
    </div>
  );
}
