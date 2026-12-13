"use client";

import Link from "next/link";
import { Heart, Star } from "lucide-react";

import type { ListingSummary } from "@/features/listings/schemas";
import { formatCurrencyCents } from "@/lib/format";
import { useWishlist } from "@/lib/wishlist-context";

interface ListingCardProps {
  listing: ListingSummary;
  onWishlistChange?: () => void;
}

export function ListingCard({ listing, onWishlistChange }: ListingCardProps) {
  const { isSaved, toggleWishlist } = useWishlist();
  const liked = isSaved(listing.id);
  const isGuestFavourite = listing.review_count > 0 && listing.rating >= 4.9;
  const twoNightTotalCents = listing.price_per_night_cents * 2;

  return (
    <article className="group relative min-w-0">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          void toggleWishlist(listing.id).then(() => {
            onWishlistChange?.();
          });
        }}
        aria-label={
          liked ? `Remove ${listing.title} from wishlist` : `Save ${listing.title} to wishlist`
        }
        className="absolute right-2.5 top-2.5 z-10 rounded-full p-0.5 transition-transform duration-150 hover:scale-110 active:scale-90"
      >
        <Heart
          className={`h-5 w-5 drop-shadow ${
            liked ? "fill-brand text-brand" : "fill-black/45 text-white"
          }`}
          strokeWidth={1.8}
        />
      </button>

      <Link href={`/listing/${listing.id}`} className="block focus:outline-none">
        <div className="relative aspect-square overflow-hidden rounded-xl bg-surface-soft">
          <img
            src={listing.image_url}
            alt={listing.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
          {isGuestFavourite && (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-ink shadow-sm backdrop-blur">
              Guest favourite
            </span>
          )}
        </div>

        <div className="mt-2 space-y-0.5">
          <h3 className="truncate text-[13px] font-semibold leading-snug text-ink">
            {listing.property_type} in {listing.city}
          </h3>
          <p className="flex items-center gap-1 truncate text-[12px] text-ink-muted">
            <span>{formatCurrencyCents(twoNightTotalCents)} for 2 nights</span>
            <span>·</span>
            <span className="inline-flex items-center gap-0.5">
              <Star className="h-2.5 w-2.5 fill-ink-muted text-ink-muted" aria-hidden="true" />
              {listing.review_count > 0 ? listing.rating.toFixed(2) : "New"}
            </span>
          </p>
        </div>
      </Link>
    </article>
  );
}
