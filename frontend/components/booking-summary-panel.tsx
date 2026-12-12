import { Star } from "lucide-react";

import type { ListingDetail } from "@/features/listings/schemas";
import { formatCurrencyCents } from "@/lib/format";

interface BookingSummaryPanelProps {
  listing: ListingDetail;
}

export function BookingSummaryPanel({ listing }: BookingSummaryPanelProps) {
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

      <p className="mt-4 rounded-xl bg-surface-soft p-3 text-xs text-ink-muted">
        Up to {listing.max_guests} {listing.max_guests === 1 ? "guest" : "guests"} · Cleaning fee{" "}
        {formatCurrencyCents(listing.cleaning_fee_cents)}
      </p>

      <div className="mt-4 text-xs text-ink-muted">
        Booking date selection and checkout will be available in the next step.
      </div>
    </aside>
  );
}
