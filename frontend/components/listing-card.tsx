import Link from "next/link";
import { Star, Users } from "lucide-react";

import type { ListingSummary } from "@/features/listings/schemas";
import { formatCurrencyCents } from "@/lib/format";

interface ListingCardProps {
  listing: ListingSummary;
}

export function ListingCard({ listing }: ListingCardProps) {
  return (
    <Link href={`/listing/${listing.id}`} className="group block focus:outline-none">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-soft">
        <img
          src={listing.image_url}
          alt={listing.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-ink shadow-sm backdrop-blur">
          {listing.property_type}
        </span>
      </div>

      <div className="mt-3 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-sm font-semibold text-ink group-hover:underline">
            {listing.location}
          </h3>
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-ink">
            <Star className="h-3.5 w-3.5 fill-ink text-ink" aria-hidden="true" />
            {listing.rating.toFixed(2)}
          </span>
        </div>

        <p className="truncate text-sm text-ink-muted">{listing.title}</p>

        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Up to {listing.max_guests}
          </span>
          <span>·</span>
          <span>
            {listing.bedrooms} {listing.bedrooms === 1 ? "bedroom" : "bedrooms"}
          </span>
        </div>

        <p className="pt-1 text-sm text-ink">
          <span className="font-semibold">
            {formatCurrencyCents(listing.price_per_night_cents)}
          </span>{" "}
          <span className="text-ink-muted">night</span>
        </p>
      </div>
    </Link>
  );
}
