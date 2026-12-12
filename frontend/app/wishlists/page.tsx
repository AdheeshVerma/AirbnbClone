"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { ListingCard } from "@/components/listing-card";
import type { ListingSummary } from "@/features/listings/schemas";
import { fetchWishlistListings } from "@/features/wishlists/api";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { useCurrentUser } from "@/lib/user-context";

export default function WishlistsPage() {
  const { currentUser, isAuthenticated, isLoading: userLoading, openAuthModal } = useCurrentUser();
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchWishlistListings();
      setListings(items);
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userLoading && isAuthenticated) {
      void loadWishlist();
    } else if (!userLoading && !isAuthenticated) {
      setListings([]);
      setLoading(false);
    }
  }, [userLoading, isAuthenticated, currentUser?.id, loadWishlist]);

  return (
    <div className="space-y-6 pb-12 pt-2">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-ink">Wishlists</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {currentUser
            ? `Saved stays for ${currentUser.name}.`
            : "Save your favourite stays to compare and book later."}
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading || userLoading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="animate-pulse space-y-2">
              <div className="aspect-square rounded-xl bg-surface-soft" />
              <div className="h-3.5 w-3/4 rounded bg-surface-soft" />
              <div className="h-3 w-1/2 rounded bg-surface-soft" />
            </div>
          ))}
        </div>
      ) : !isAuthenticated ? (
        <div className="rounded-2xl border border-surface-border bg-surface-soft p-12 text-center">
          <h2 className="text-lg font-semibold text-ink">Log in to view your wishlists</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Log in as a Guest or Host to save and revisit your favourite stays.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("login", "guest")}
            className="mt-5 inline-block rounded-xl bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
          >
            Log in
          </button>
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface-soft p-12 text-center">
          <h2 className="text-lg font-semibold text-ink">No saved stays yet</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Tap the heart icon on any stay while exploring to save it here.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Start exploring
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onWishlistChange={() => {
                setListings((prev) => prev.filter((item) => item.id !== listing.id));
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
