"use client";

import { useState, type FormEvent } from "react";

import {
  PROPERTY_TYPES,
  listingFormInputSchema,
  type ListingDetail,
  type ListingFormInput,
} from "@/features/listings/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";

interface ListingFormProps {
  initialListing?: ListingDetail | null;
  onSubmit: (values: ListingFormInput) => Promise<void>;
  onCancel: () => void;
  submitLabel: string;
}

export function ListingForm({
  initialListing,
  onSubmit,
  onCancel,
  submitLabel,
}: ListingFormProps) {
  const [title, setTitle] = useState(initialListing?.title ?? "");
  const [description, setDescription] = useState(initialListing?.description ?? "");
  const [location, setLocation] = useState(initialListing?.location ?? "");
  const [city, setCity] = useState(initialListing?.city ?? "");
  const [country, setCountry] = useState(initialListing?.country ?? "United States");
  const [propertyType, setPropertyType] = useState(
    initialListing?.property_type ?? PROPERTY_TYPES[0],
  );
  const [priceDollars, setPriceDollars] = useState(
    initialListing ? String(initialListing.price_per_night_cents / 100) : "180",
  );
  const [cleaningFeeDollars, setCleaningFeeDollars] = useState(
    initialListing ? String(initialListing.cleaning_fee_cents / 100) : "50",
  );
  const [maxGuests, setMaxGuests] = useState(String(initialListing?.max_guests ?? 4));
  const [bedrooms, setBedrooms] = useState(String(initialListing?.bedrooms ?? 2));
  const [beds, setBeds] = useState(String(initialListing?.beds ?? 2));
  const [bathrooms, setBathrooms] = useState(String(initialListing?.bathrooms ?? 1));
  const [imageUrl, setImageUrl] = useState(
    initialListing?.image_url ??
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
  );
  const [amenitiesText, setAmenitiesText] = useState(
    initialListing?.amenities.join(", ") ?? "Wifi, Kitchen, Air conditioning",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const parsedCandidate = listingFormInputSchema.safeParse({
      title,
      description,
      location,
      city,
      country,
      property_type: propertyType,
      price_per_night_cents: Math.round(Number(priceDollars) * 100),
      cleaning_fee_cents: Math.round(Number(cleaningFeeDollars || "0") * 100),
      max_guests: Number(maxGuests),
      bedrooms: Number(bedrooms),
      beds: Number(beds),
      bathrooms: Number(bathrooms),
      image_url: imageUrl,
      image_urls: [imageUrl.trim()].filter(Boolean),
      amenities: amenitiesText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    });

    if (!parsedCandidate.success) {
      setError(parsedCandidate.error.issues[0]?.message ?? "Please check the form fields.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(parsedCandidate.data);
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-surface-border bg-white p-6 shadow-sm"
    >
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold text-ink">Title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Modern Cedar Loft"
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold text-ink">Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={3}
            placeholder="Describe what makes your stay memorable..."
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">Location label</span>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
            placeholder="Sedona, Arizona"
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">Property type</span>
          <select
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          >
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">City</span>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">Country</span>
          <input
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">Nightly price (USD)</span>
          <input
            type="number"
            min="1"
            step="1"
            value={priceDollars}
            onChange={(e) => setPriceDollars(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">Cleaning fee (USD)</span>
          <input
            type="number"
            min="0"
            step="1"
            value={cleaningFeeDollars}
            onChange={(e) => setCleaningFeeDollars(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-4">
          <label className="block">
            <span className="text-xs font-semibold text-ink">Max guests</span>
            <input
              type="number"
              min="1"
              max="32"
              value={maxGuests}
              onChange={(e) => setMaxGuests(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-ink">Bedrooms</span>
            <input
              type="number"
              min="0"
              max="30"
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-ink">Beds</span>
            <input
              type="number"
              min="1"
              max="50"
              value={beds}
              onChange={(e) => setBeds(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-ink">Bathrooms</span>
            <input
              type="number"
              min="0.5"
              step="0.5"
              max="30"
              value={bathrooms}
              onChange={(e) => setBathrooms(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
            />
          </label>
        </div>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold text-ink">Cover image URL</span>
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold text-ink">Amenities (comma separated)</span>
          <input
            type="text"
            value={amenitiesText}
            onChange={(e) => setAmenitiesText(e.target.value)}
            placeholder="Wifi, Kitchen, Pool, Free parking"
            className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-surface-border pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-surface-border px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface-soft"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
