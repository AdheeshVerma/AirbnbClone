"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Lock, Star, X } from "lucide-react";

import {
  PROPERTY_TYPES,
  listingFormInputSchema,
  type ListingDetail,
  type ListingFormInput,
} from "@/features/listings/schemas";
import { uploadListingImage } from "@/features/media/api";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { useCurrentUser } from "@/lib/user-context";

interface ListingFormProps {
  initialListing?: ListingDetail | null;
  onSubmit: (values: ListingFormInput) => Promise<void>;
  onCancel: () => void;
  submitLabel: string;
}

interface GalleryPreview {
  storageRef: string;
  previewUrl: string;
}

export function ListingForm({
  initialListing,
  onSubmit,
  onCancel,
  submitLabel,
}: ListingFormProps) {
  const { currentUser } = useCurrentUser();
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

  const [gallery, setGallery] = useState<GalleryPreview[]>(() => {
    const urls = initialListing?.image_urls?.length
      ? initialListing.image_urls
      : initialListing?.image_url
        ? [initialListing.image_url]
        : [];
    return urls.map((url) => ({ storageRef: url, previewUrl: url }));
  });
  const [coverIndex, setCoverIndex] = useState<number>(() => {
    if (!initialListing?.image_url || !initialListing?.image_urls?.length) return 0;
    const match = initialListing.image_urls.indexOf(initialListing.image_url);
    return match >= 0 ? match : 0;
  });

  const [uploading, setUploading] = useState(false);
  const [amenitiesText, setAmenitiesText] = useState(
    initialListing?.amenities.join(", ") ?? "Wifi, Kitchen, Air conditioning",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setError(null);
    setUploading(true);
    try {
      const uploadedItems: GalleryPreview[] = [];
      for (const file of files) {
        const res = await uploadListingImage(file, currentUser?.id);
        uploadedItems.push({ storageRef: res.storage_ref, previewUrl: res.url });
      }
      setGallery((prev) => {
        const next = [...prev, ...uploadedItems];
        if (prev.length === 0 && next.length > 0) {
          setCoverIndex(0);
        }
        return next;
      });
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const removeGalleryItem = (index: number) => {
    setGallery((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      setCoverIndex((current) => {
        if (next.length === 0) return 0;
        if (index === current) return 0;
        if (index < current) return current - 1;
        return current;
      });
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (gallery.length === 0) {
      setError("Please upload at least one image for your listing.");
      return;
    }

    const safeCoverIndex = Math.min(coverIndex, gallery.length - 1);
    const galleryRefs = gallery.map((item) => item.storageRef);
    const coverRef = galleryRefs[safeCoverIndex];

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
      image_url: coverRef,
      image_urls: galleryRefs,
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

        {/* Private S3 gallery uploader + interactive cover selector */}
        <div className="space-y-3 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-ink">Listing gallery images (S3)</span>
              <p className="text-[11px] text-ink-muted">
                Click any photo below to set it as the cover image.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Private bucket · short-lived signed URLs
            </span>
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-surface-soft px-4 py-4 text-xs font-semibold text-ink transition hover:border-ink">
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>
              {uploading ? "Uploading securely to S3..." : "Upload images to S3 (JPEG/PNG/WebP)"}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              disabled={uploading}
              onChange={(e) => void handleFileUpload(e)}
              className="sr-only"
            />
          </label>

          {gallery.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {gallery.map((item, idx) => {
                const isCover = idx === Math.min(coverIndex, gallery.length - 1);
                return (
                  <div
                    key={`${item.storageRef}-${idx}`}
                    className={`group relative aspect-square overflow-hidden rounded-xl border-2 transition ${
                      isCover
                        ? "border-brand ring-2 ring-brand/25"
                        : "border-surface-border hover:border-ink"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setCoverIndex(idx)}
                      aria-label={
                        isCover
                          ? `Photo ${idx + 1} is the cover image`
                          : `Set photo ${idx + 1} as cover image`
                      }
                      className="h-full w-full focus:outline-none"
                    >
                      <img
                        src={item.previewUrl}
                        alt={`Gallery image ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>

                    {isCover ? (
                      <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                        <Star className="h-2.5 w-2.5 fill-white" aria-hidden="true" />
                        Cover
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCoverIndex(idx)}
                        className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100"
                      >
                        Set cover
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => removeGalleryItem(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white transition hover:bg-black"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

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
          disabled={submitting || uploading}
          className="rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
