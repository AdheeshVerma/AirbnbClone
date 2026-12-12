"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Bath, BedDouble, CheckCircle2, MapPin, ShieldCheck, Star, Users } from "lucide-react";

import { BookingSummaryPanel } from "@/components/booking-summary-panel";
import { fetchListingById } from "@/features/listings/api";
import type { ListingDetail } from "@/features/listings/schemas";
import { ApiError, getUserFacingErrorMessage } from "@/lib/api-error";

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
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-1/3 rounded bg-surface-soft" />
        <div className="grid h-80 grid-cols-1 gap-3 md:grid-cols-4">
          <div className="rounded-2xl bg-surface-soft md:col-span-2" />
          <div className="hidden rounded-2xl bg-surface-soft md:block" />
          <div className="hidden rounded-2xl bg-surface-soft md:block" />
        </div>
        <div className="h-40 rounded-2xl bg-surface-soft" />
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
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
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
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-ink px-4 py-2 text-sm font-medium text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Explore
        </Link>
      </div>
    );
  }

  const galleryImages =
    listing.image_urls.length > 0 ? listing.image_urls : [listing.image_url];
  const primaryImage = galleryImages[0];
  const secondaryImages = galleryImages.slice(1, 3);

  return (
    <div className="space-y-8 pb-12">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to stays
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {listing.title}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
          <span className="flex items-center gap-1 font-medium text-ink">
            <Star className="h-4 w-4 fill-ink text-ink" aria-hidden="true" />
            {listing.rating.toFixed(2)}
            <span className="font-normal text-ink-muted">({listing.review_count} reviews)</span>
          </span>
          <span>·</span>
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {listing.location}
          </span>
          <span>·</span>
          <span className="rounded-full bg-surface-soft px-2.5 py-0.5 text-xs font-medium text-ink">
            {listing.property_type}
          </span>
        </div>
      </div>

      {/* Image gallery */}
      <div className="grid grid-cols-1 gap-3 overflow-hidden rounded-2xl md:grid-cols-4 md:h-[420px]">
        <div className={secondaryImages.length > 0 ? "md:col-span-2 h-72 md:h-full" : "md:col-span-4 h-72 md:h-full"}>
          <img
            src={primaryImage}
            alt={listing.title}
            className="h-full w-full object-cover"
          />
        </div>
        {secondaryImages.map((imgUrl, idx) => (
          <div
            key={`${imgUrl}-${idx}`}
            className={secondaryImages.length === 1 ? "md:col-span-2 hidden md:block h-full" : "hidden md:block h-full"}
          >
            <img
              src={imgUrl}
              alt={`${listing.title} photo ${idx + 2}`}
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>

      {/* Main details + booking panel */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-surface-border pb-6">
            <div>
              <h2 className="text-xl font-semibold text-ink">
                Hosted by {listing.host.name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-ink-muted">
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {listing.max_guests} guests
                </span>
                <span className="flex items-center gap-1.5">
                  <BedDouble className="h-4 w-4" aria-hidden="true" />
                  {listing.bedrooms} bedrooms · {listing.beds} beds
                </span>
                <span className="flex items-center gap-1.5">
                  <Bath className="h-4 w-4" aria-hidden="true" />
                  {listing.bathrooms} baths
                </span>
              </div>
            </div>
            {listing.host.is_superhost && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-semibold text-brand-dark">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Superhost
              </span>
            )}
          </div>

          <section className="space-y-2 border-b border-surface-border pb-6">
            <h3 className="text-lg font-semibold text-ink">About this place</h3>
            <p className="leading-relaxed text-ink-muted">{listing.description}</p>
          </section>

          {listing.amenities.length > 0 && (
            <section className="space-y-4 border-b border-surface-border pb-6">
              <h3 className="text-lg font-semibold text-ink">What this place offers</h3>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {listing.amenities.map((amenity) => (
                  <li key={amenity} className="flex items-center gap-2.5 text-sm text-ink">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {amenity}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {listing.host.bio && (
            <section className="space-y-2">
              <h3 className="text-lg font-semibold text-ink">Meet your host</h3>
              <div className="flex items-center gap-4 rounded-2xl border border-surface-border bg-surface-soft p-4">
                {listing.host.avatar_url ? (
                  <img
                    src={listing.host.avatar_url}
                    alt={listing.host.name}
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-lg font-bold text-white">
                    {listing.host.name.charAt(0)}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-ink">{listing.host.name}</p>
                  <p className="text-sm text-ink-muted">{listing.host.bio}</p>
                </div>
              </div>
            </section>
          )}
        </div>

        <div>
          <BookingSummaryPanel listing={listing} />
        </div>
      </div>
    </div>
  );
}
