"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  Flame,
  Info,
  Laptop,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Trees,
  Utensils,
  Waves,
  Wifi,
  Wind,
} from "lucide-react";

import { BookingSummaryPanel } from "@/components/booking-summary-panel";
import { ListingGallery } from "@/components/listing-gallery";
import { ReviewsSection } from "@/components/reviews-section";
import { fetchListingById } from "@/features/listings/api";
import type { ListingDetail } from "@/features/listings/schemas";
import { ApiError, getUserFacingErrorMessage } from "@/lib/api-error";

function AmenityIcon({ name }: { name: string }) {
  const lower = name.toLowerCase();
  const className = "h-5 w-5 shrink-0 stroke-[1.6] text-ink";
  if (lower.includes("wifi") || lower.includes("internet")) return <Wifi className={className} />;
  if (lower.includes("kitchen")) return <Utensils className={className} />;
  if (lower.includes("air") || lower.includes("ac")) return <Snowflake className={className} />;
  if (lower.includes("park")) return <Car className={className} />;
  if (lower.includes("pool") || lower.includes("tub")) return <Waves className={className} />;
  if (lower.includes("fire")) return <Flame className={className} />;
  if (lower.includes("garden") || lower.includes("view")) return <Trees className={className} />;
  if (lower.includes("work")) return <Laptop className={className} />;
  if (lower.includes("balcony")) return <Wind className={className} />;
  return <CheckCircle2 className={className} />;
}

export default function ListingDetailsPage() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id;
  const listingId = Number(rawId);

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      setNotFound(false);

      if (!Number.isInteger(listingId) || listingId <= 0) {
        if (active) {
          setNotFound(true);
          setLoading(false);
        }
        return;
      }

      try {
        const detail = await fetchListingById(listingId);
        if (active) setListing(detail);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else {
          setError(getUserFacingErrorMessage(err));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [listingId]);

  if (loading) {
    return (
      <div
        className="mx-auto max-w-[1120px] space-y-6 py-4"
        role="status"
        aria-label="Loading listing"
      >
        <div className="skeleton h-8 w-1/3 rounded-lg" />
        <div className="grid h-80 grid-cols-1 gap-2 md:grid-cols-4">
          <div className="skeleton rounded-xl md:col-span-2" />
          <div className="skeleton hidden rounded-xl md:block" />
          <div className="skeleton hidden rounded-xl md:block" />
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="space-y-3 md:col-span-2">
            <div className="skeleton h-6 w-1/2 rounded" />
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-28 w-full rounded-xl" />
          </div>
          <div className="skeleton h-56 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-surface-border bg-surface-soft p-10 text-center">
        <h1 className="text-xl font-bold text-ink">Stay not found</h1>
        <p className="mt-2 text-sm text-ink-muted">
          The listing you are looking for may have been removed or does not exist.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Explore
        </Link>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <p className="text-sm font-medium text-red-700">{error ?? "Failed to load listing."}</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-ink px-4 py-2 text-sm font-medium text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Explore
        </Link>
      </div>
    );
  }

  const topHighlightAmenity = listing.amenities[0] ?? "Great location";

  return (
    <div className="mx-auto max-w-[1120px] space-y-6 pb-16">
      {/* Title */}
      <div className="space-y-1.5">
        <h1 className="text-[26px] font-semibold tracking-tight text-ink">{listing.title}</h1>
      </div>

      {/* 5-photo Airbnb mosaic grid + Show all photos modal */}
      <ListingGallery
        title={listing.title}
        coverUrl={listing.image_url}
        imageUrls={listing.image_urls}
      />

      {/* Sub-navigation bar matching airbnb.co.in */}
      <nav
        className="flex items-center gap-6 border-b border-surface-border text-sm font-semibold text-ink"
        aria-label="Listing sections"
      >
        <a href="#photos" className="border-b-2 border-ink pb-3">
          Photos
        </a>
        <a href="#amenities" className="border-b-2 border-transparent pb-3 text-ink-muted hover:text-ink">
          Amenities
        </a>
        <a href="#reviews" className="border-b-2 border-transparent pb-3 text-ink-muted hover:text-ink">
          Reviews
        </a>
        <a href="#location" className="border-b-2 border-transparent pb-3 text-ink-muted hover:text-ink">
          Location
        </a>
      </nav>

      {/* Main 2-column layout staying side-by-side at md+ */}
      <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_320px] lg:gap-16 lg:grid-cols-[minmax(0,1fr)_370px]">
        <div className="space-y-7">
          {/* Property summary + host avatar row */}
          <div className="space-y-1 border-b border-surface-border pb-6">
            <h2 className="text-[22px] font-semibold text-ink">
              Entire {listing.property_type.toLowerCase()} in {listing.location}
            </h2>
            <p className="text-[15px] text-ink">
              {listing.max_guests} guests · {listing.bedrooms}{" "}
              {listing.bedrooms === 1 ? "bedroom" : "bedrooms"} · {listing.beds}{" "}
              {listing.beds === 1 ? "bed" : "beds"} · {listing.bathrooms}{" "}
              {listing.bathrooms === 1 ? "bathroom" : "bathrooms"}
            </p>
            <div className="flex items-center gap-1.5 pt-1 text-sm font-semibold text-ink">
              <Star className="h-3.5 w-3.5 fill-ink text-ink" aria-hidden="true" />
              {listing.review_count > 0 ? (
                <>
                  <span>{listing.rating.toFixed(2)}</span>
                  <span>·</span>
                  <a href="#reviews" className="underline">
                    {listing.review_count} {listing.review_count === 1 ? "review" : "reviews"}
                  </a>
                </>
              ) : (
                <span>New</span>
              )}
            </div>
          </div>

          {/* Host row with avatar on left */}
          <div className="flex items-center gap-4 border-b border-surface-border pb-6">
            {listing.host.avatar_url ? (
              <img
                src={listing.host.avatar_url}
                alt={listing.host.name}
                className="h-11 w-11 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">
                {listing.host.name.charAt(0)}
              </div>
            )}
            <div>
              <p className="text-[16px] font-semibold text-ink">Hosted by {listing.host.name}</p>
              <p className="text-sm text-ink-muted">
                {listing.host.is_superhost ? "Superhost · " : ""}4 years hosting
              </p>
            </div>
          </div>

          {/* Property highlights */}
          <div className="space-y-5 border-b border-surface-border pb-6">
            <div className="flex items-start gap-4">
              <MapPin className="mt-0.5 h-6 w-6 shrink-0 stroke-[1.5] text-ink" aria-hidden="true" />
              <div>
                <p className="text-[15px] font-semibold text-ink">
                  In {listing.city}&apos;s prime setting
                </p>
                <p className="text-sm text-ink-muted">
                  Guests love exploring {listing.location} right from this thoughtfully curated
                  stay.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Sparkles
                className="mt-0.5 h-6 w-6 shrink-0 stroke-[1.5] text-ink"
                aria-hidden="true"
              />
              <div>
                <p className="text-[15px] font-semibold text-ink">{topHighlightAmenity}</p>
                <p className="text-sm text-ink-muted">
                  One of the most loved features highlighted by past guests.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <MessageSquare
                className="mt-0.5 h-6 w-6 shrink-0 stroke-[1.5] text-ink"
                aria-hidden="true"
              />
              <div>
                <p className="text-[15px] font-semibold text-ink">
                  {listing.host.name.split(" ")[0]}&apos;s helpful hosting
                </p>
                <p className="text-sm text-ink-muted">
                  {listing.host.bio ??
                    "Known for responsive communication and clear guidance throughout your stay."}
                </p>
              </div>
            </div>
            <p className="flex items-center gap-2 pt-1 text-xs text-ink-muted">
              <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
              Learn more about summaries
            </p>
          </div>

          {/* About */}
          <section className="space-y-2 border-b border-surface-border pb-6">
            <p className="text-[15px] leading-relaxed text-ink">{listing.description}</p>
          </section>

          {/* Amenities */}
          {listing.amenities.length > 0 && (
            <section id="amenities" className="space-y-4 border-b border-surface-border pb-6">
              <h3 className="text-[22px] font-semibold text-ink">What this place offers</h3>
              <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {listing.amenities.map((amenity) => (
                  <li key={amenity} className="flex items-center gap-3.5 text-[15px] text-ink">
                    <AmenityIcon name={amenity} />
                    <span>{amenity}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Reviews CRUD section */}
          <ReviewsSection
            listingId={listing.id}
            initialRating={listing.rating}
            initialReviewCount={listing.review_count}
            onStatsChange={(avgRating, count) => {
              setListing((prev) =>
                prev ? { ...prev, rating: avgRating, review_count: count } : prev,
              );
            }}
          />

          {/* Location anchor */}
          <section id="location" className="space-y-2">
            <h3 className="text-[22px] font-semibold text-ink">Where you&apos;ll be</h3>
            <p className="flex items-center gap-1.5 text-[15px] text-ink-muted">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {listing.location}, {listing.country}
            </p>
            {listing.host.is_superhost && (
              <p className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-ink-muted">
                <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
                Exact address shared after booking confirmation.
              </p>
            )}
          </section>
        </div>

        {/* Sticky reservation sidebar */}
        <div>
          <BookingSummaryPanel listing={listing} />
        </div>
      </div>
    </div>
  );
}
