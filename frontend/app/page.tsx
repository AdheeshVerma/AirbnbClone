"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { ListingCard } from "@/components/listing-card";
import { SearchFilters, type FilterFormValues } from "@/components/search-filters";
import { fetchListings } from "@/features/listings/api";
import type { PaginatedListings } from "@/features/listings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";

function parseOptionalPositiveInt(value: string | null): number | undefined {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : undefined;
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
    }),
    [searchParams],
  );

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [data, setData] = useState<PaginatedListings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        page_size: 8,
      });
      setData(response);
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [currentFilters, page]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const updateQuery = (values: FilterFormValues, nextPage = 1) => {
    const params = new URLSearchParams();
    if (values.location.trim()) params.set("location", values.location.trim());
    if (values.minPrice.trim()) params.set("minPrice", values.minPrice.trim());
    if (values.maxPrice.trim()) params.set("maxPrice", values.maxPrice.trim());
    if (values.guests.trim()) params.set("guests", values.guests.trim());
    if (values.propertyType.trim()) params.set("propertyType", values.propertyType.trim());
    if (nextPage > 1) params.set("page", String(nextPage));

    const queryString = params.toString();
    router.push(queryString ? `/?${queryString}` : "/");
  };

  const resetFilters = () => {
    router.push("/");
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Find your next stay
        </h1>
        <p className="text-sm text-ink-muted">
          Explore curated cabins, villas, lofts, and homes ready to book.
        </p>
      </div>

      <SearchFilters
        key={searchParams.toString()}
        initialValues={currentFilters}
        onApply={(values) => updateQuery(values, 1)}
        onReset={resetFilters}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="animate-pulse space-y-3">
              <div className="aspect-[4/3] rounded-2xl bg-surface-soft" />
              <div className="h-4 w-3/4 rounded bg-surface-soft" />
              <div className="h-3 w-1/2 rounded bg-surface-soft" />
              <div className="h-4 w-1/3 rounded bg-surface-soft" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void loadListings()}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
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
            className="mt-4 rounded-xl border border-ink px-4 py-2 text-sm font-medium text-ink transition hover:bg-ink hover:text-white"
          >
            Clear all filters
          </button>
        </div>
      ) : data ? (
        <div className="space-y-8">
          <p className="text-xs font-medium text-ink-muted">
            Showing {data.items.length} of {data.total} {data.total === 1 ? "stay" : "stays"}
          </p>

          <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {data.items.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>

          {data.total_pages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-4">
              <button
                type="button"
                disabled={data.page <= 1}
                onClick={() => updateQuery(currentFilters, data.page - 1)}
                className="flex items-center gap-1 rounded-full border border-surface-border px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <span className="text-sm text-ink-muted">
                Page {data.page} of {data.total_pages}
              </span>
              <button
                type="button"
                disabled={data.page >= data.total_pages}
                onClick={() => updateQuery(currentFilters, data.page + 1)}
                className="flex items-center gap-1 rounded-full border border-surface-border px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-40"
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
      fallback={<div className="py-12 text-center text-sm text-ink-muted">Loading stays...</div>}
    >
      <ExploreContent />
    </Suspense>
  );
}
