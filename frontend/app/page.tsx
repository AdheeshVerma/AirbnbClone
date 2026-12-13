"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronLeft, ChevronRight, Map as MapIcon } from "lucide-react";

import { ExploreExtras } from "@/components/explore-extras";
import { ListingCard } from "@/components/listing-card";
import { SearchFilters, type FilterFormValues } from "@/components/search-filters";
import { StaticMapPanel } from "@/components/static-map-panel";
import { fetchListings } from "@/features/listings/api";
import type { ListingSummary, PaginatedListings } from "@/features/listings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";

function parseOptionalPositiveInt(value: string | null): number | undefined {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : undefined;
}

function ListingSectionRow({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle?: string;
  items: ListingSummary[];
}) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-[19px] font-semibold tracking-tight text-ink">
            <span>{title}</span>
            <span
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-soft text-ink"
              aria-hidden="true"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </h2>
          {subtitle && <p className="text-[13px] text-ink-muted">{subtitle}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
        {items.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>
    </section>
  );
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentFilters = useMemo<FilterFormValues>(
    () => ({
      location: searchParams.get("location") ?? "",
      minPrice: searchParams.get("minPrice") ?? "",
      maxPrice: searchParams.get("maxPrice") ?? "",
      guests: searchParams.get("guests") ?? "",
      propertyType: searchParams.get("propertyType") ?? "",
      checkIn: searchParams.get("checkIn") ?? "",
      checkOut: searchParams.get("checkOut") ?? "",
      nearby: searchParams.get("nearby") === "1",
    }),
    [searchParams],
  );

  const showMapEligible = Boolean(currentFilters.location || currentFilters.nearby);
  const hasActiveFilter = Boolean(
    currentFilters.location ||
      currentFilters.nearby ||
      currentFilters.minPrice ||
      currentFilters.maxPrice ||
      currentFilters.guests ||
      currentFilters.propertyType,
  );

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [data, setData] = useState<PaginatedListings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [hoveredListingId, setHoveredListingId] = useState<number | null>(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const minDollars = parseOptionalPositiveInt(currentFilters.minPrice || null);
      const maxDollars = parseOptionalPositiveInt(currentFilters.maxPrice || null);
      const guests = parseOptionalPositiveInt(currentFilters.guests || null);

      const response = await fetchListings({
        location: currentFilters.location || undefined,
        min_price_cents: minDollars !== undefined ? minDollars * 100 : undefined,
        max_price_cents: maxDollars !== undefined ? maxDollars * 100 : undefined,
        guests: guests && guests > 0 ? guests : undefined,
        property_type: currentFilters.propertyType || undefined,
        page,
        page_size: hasActiveFilter ? 15 : 20,
      });
      setData(response);
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [currentFilters, page, hasActiveFilter]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const updateQuery = (values: FilterFormValues, nextPage = 1) => {
    const params = new URLSearchParams();
    if (values.location.trim()) {
      params.set("location", values.location.trim());
    } else if (values.nearby) {
      params.set("nearby", "1");
    }
    if (values.minPrice.trim()) params.set("minPrice", values.minPrice.trim());
    if (values.maxPrice.trim()) params.set("maxPrice", values.maxPrice.trim());
    if (values.guests.trim()) params.set("guests", values.guests.trim());
    if (values.propertyType.trim()) params.set("propertyType", values.propertyType.trim());
    if (values.checkIn?.trim()) params.set("checkIn", values.checkIn.trim());
    if (values.checkOut?.trim()) params.set("checkOut", values.checkOut.trim());
    if (nextPage > 1) params.set("page", String(nextPage));

    const queryString = params.toString();
    router.push(queryString ? `/?${queryString}` : "/");
  };

  const resetFilters = () => {
    router.push("/");
  };

  const guestFavourites = useMemo(
    () => (data?.items ?? []).filter((item) => item.rating >= 4.9).slice(0, 7),
    [data],
  );
  const popularHomes = useMemo(() => {
    const favIds = new Set(guestFavourites.map((item) => item.id));
    return (data?.items ?? []).filter((item) => !favIds.has(item.id)).slice(0, 7);
  }, [data, guestFavourites]);
  const moreStays = useMemo(() => {
    const shownIds = new Set([...guestFavourites, ...popularHomes].map((item) => item.id));
    return (data?.items ?? []).filter((item) => !shownIds.has(item.id));
  }, [data, guestFavourites, popularHomes]);

  return (
    <div className="space-y-6 pb-8">
      <SearchFilters
        key={searchParams.toString()}
        initialValues={currentFilters}
        onApply={(values) => updateQuery(values, 1)}
        onReset={resetFilters}
      />

      {loading ? (
        <div className="space-y-8" role="status" aria-label="Loading stays">
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
            {Array.from({ length: 14 }).map((_, idx) => (
              <div key={idx} className="space-y-2">
                <div className="skeleton aspect-square rounded-xl" />
                <div className="skeleton h-3.5 w-3/4 rounded" />
                <div className="skeleton h-3 w-1/2 rounded" />
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void loadListings()}
            className="mt-3 rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      ) : data && data.items.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface-soft p-12 text-center">
          <h2 className="text-lg font-semibold text-ink">No matching stays found</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Try adjusting your location, price range, or guest count.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-full border border-ink px-5 py-2 text-sm font-medium text-ink transition hover:bg-ink hover:text-white"
          >
            Clear all filters
          </button>
        </div>
      ) : data ? (
        <div className="animate-fade-in-up space-y-9">
          {!hasActiveFilter ? (
            <>
              <ListingSectionRow
                title="Guest favourite homes"
                subtitle="Indian guests often rate these homes highly"
                items={guestFavourites}
              />
              <ListingSectionRow title="Popular homes" items={popularHomes} />
              <ListingSectionRow title="More stays to explore" items={moreStays} />
              <ExploreExtras
                onSelectCity={(city) => updateQuery({ ...currentFilters, location: city }, 1)}
              />
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink-muted">
                  {data.total} {data.total === 1 ? "stay" : "stays"}
                  {currentFilters.nearby
                    ? " near you"
                    : currentFilters.location
                      ? ` in "${currentFilters.location}"`
                      : " found"}
                </p>
                {showMapEligible && (
                  <button
                    type="button"
                    onClick={() => setShowMap((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-surface-border bg-white px-3.5 py-1.5 text-xs font-semibold text-ink shadow-sm transition hover:border-ink"
                  >
                    <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {showMap ? "Hide map" : "Show map"}
                  </button>
                )}
              </div>

              {showMapEligible && showMap ? (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_440px] xl:grid-cols-[minmax(0,1fr)_520px]">
                  <div className="grid grid-cols-2 content-start gap-x-3.5 gap-y-5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                    {data.items.map((listing) => (
                      <div
                        key={listing.id}
                        onMouseEnter={() => setHoveredListingId(listing.id)}
                        onMouseLeave={() => setHoveredListingId(null)}
                      >
                        <ListingCard listing={listing} />
                      </div>
                    ))}
                  </div>
                  <StaticMapPanel
                    listings={data.items}
                    locationLabel={currentFilters.location}
                    isNearby={currentFilters.nearby}
                    hoveredListingId={hoveredListingId}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
                  {data.items.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
              )}
            </div>
          )}

          {data.total_pages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                type="button"
                disabled={data.page <= 1}
                onClick={() => updateQuery(currentFilters, data.page - 1)}
                className="flex items-center gap-1 rounded-full border border-surface-border px-4 py-2 text-xs font-medium text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <span className="text-xs text-ink-muted">
                Page {data.page} of {data.total_pages}
              </span>
              <button
                type="button"
                disabled={data.page >= data.total_pages}
                onClick={() => updateQuery(currentFilters, data.page + 1)}
                className="flex items-center gap-1 rounded-full border border-surface-border px-4 py-2 text-xs font-medium text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 py-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
          {Array.from({ length: 14 }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <div className="skeleton aspect-square rounded-xl" />
              <div className="skeleton h-3.5 w-3/4 rounded" />
              <div className="skeleton h-3 w-1/2 rounded" />
            </div>
          ))}
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
