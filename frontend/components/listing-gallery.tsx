"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Grip, X } from "lucide-react";

interface ListingGalleryProps {
  title: string;
  coverUrl: string;
  imageUrls: string[];
}

export function ListingGallery({ title, coverUrl, imageUrls }: ListingGalleryProps) {
  const [tourOpen, setTourOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Put cover image first, followed by unique remaining gallery images.
  const photos = useMemo(() => {
    const ordered: string[] = [];
    const seen = new Set<string>();
    for (const url of [coverUrl, ...imageUrls]) {
      const trimmed = url.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        ordered.push(trimmed);
      }
    }
    return ordered;
  }, [coverUrl, imageUrls]);

  useEffect(() => {
    if (!tourOpen && lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
        } else {
          setTourOpen(false);
        }
      } else if (lightboxIndex !== null && event.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % photos.length));
      } else if (lightboxIndex !== null && event.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length,
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [tourOpen, lightboxIndex, photos.length]);

  const hero = photos[0];
  const extras = photos.slice(1, 5);

  const openPhotoTour = (focusIndex?: number) => {
    setTourOpen(true);
    if (focusIndex !== undefined && focusIndex > 0) {
      window.setTimeout(() => {
        document.getElementById(`tour-photo-${focusIndex}`)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 60);
    }
  };

  return (
    <>
      {/* Mosaic photo grid matching airbnb.co.in */}
      <div id="photos" className="relative overflow-hidden rounded-xl">
        {photos.length >= 5 ? (
          <div className="grid grid-cols-1 gap-2 md:h-[420px] md:grid-cols-4 md:grid-rows-2">
            <button
              type="button"
              onClick={() => openPhotoTour(0)}
              className="group relative h-72 overflow-hidden bg-surface-soft md:col-span-2 md:row-span-2 md:h-full"
            >
              <img
                src={hero}
                alt={title}
                className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
              />
            </button>
            {extras.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => openPhotoTour(idx + 1)}
                className="group relative hidden h-full overflow-hidden bg-surface-soft md:block"
              >
                <img
                  src={url}
                  alt={`${title} photo ${idx + 2}`}
                  className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
                />
              </button>
            ))}
          </div>
        ) : photos.length === 4 ? (
          <div className="grid grid-cols-1 gap-2 md:h-[420px] md:grid-cols-4 md:grid-rows-2">
            <button
              type="button"
              onClick={() => openPhotoTour(0)}
              className="group relative h-72 overflow-hidden bg-surface-soft md:col-span-2 md:row-span-2 md:h-full"
            >
              <img
                src={hero}
                alt={title}
                className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
              />
            </button>
            <button
              type="button"
              onClick={() => openPhotoTour(1)}
              className="group relative hidden h-full overflow-hidden bg-surface-soft md:col-span-2 md:block"
            >
              <img
                src={extras[0]}
                alt={`${title} photo 2`}
                className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
              />
            </button>
            {extras.slice(1, 3).map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => openPhotoTour(idx + 2)}
                className="group relative hidden h-full overflow-hidden bg-surface-soft md:block"
              >
                <img
                  src={url}
                  alt={`${title} photo ${idx + 3}`}
                  className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
                />
              </button>
            ))}
          </div>
        ) : photos.length >= 2 ? (
          <div className="grid grid-cols-1 gap-2 md:h-[420px] md:grid-cols-4">
            <button
              type="button"
              onClick={() => openPhotoTour(0)}
              className="group relative h-72 overflow-hidden bg-surface-soft md:col-span-2 md:h-full"
            >
              <img
                src={hero}
                alt={title}
                className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
              />
            </button>
            {extras.slice(0, 2).map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => openPhotoTour(idx + 1)}
                className={`group relative hidden h-full overflow-hidden bg-surface-soft md:block ${
                  extras.length === 1 ? "md:col-span-2" : ""
                }`}
              >
                <img
                  src={url}
                  alt={`${title} photo ${idx + 2}`}
                  className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
                />
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openPhotoTour(0)}
            className="group relative block h-72 w-full overflow-hidden bg-surface-soft md:h-[420px]"
          >
            <img
              src={hero}
              alt={title}
              className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
            />
          </button>
        )}

        {/* Show all photos floating button */}
        <button
          type="button"
          onClick={() => openPhotoTour()}
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-lg border border-ink/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink shadow-md transition hover:scale-[1.02] hover:bg-surface-soft"
        >
          <Grip className="h-4 w-4" aria-hidden="true" />
          Show all photos
        </button>
      </div>

      {/* Full-screen Photo tour modal (no room titles) */}
      {tourOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-surface"
          role="dialog"
          aria-modal="true"
          aria-label="Photo tour"
        >
          {/* Sticky modal header */}
          <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-surface-border bg-surface px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setTourOpen(false)}
              aria-label="Close photo tour"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-surface-soft"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <p className="truncate text-sm font-semibold text-ink">
              {title} · {photos.length} {photos.length === 1 ? "photo" : "photos"}
            </p>
            <span className="h-9 w-9" aria-hidden="true" />
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-4xl space-y-8">
              {/* Thumbnail strip */}
              <div className="space-y-3">
                <h2 className="text-xl font-semibold text-ink">Photo tour</h2>
                <div className="flex gap-2.5 overflow-x-auto pb-2">
                  {photos.map((url, idx) => (
                    <button
                      key={`thumb-${url}-${idx}`}
                      type="button"
                      onClick={() => {
                        document.getElementById(`tour-photo-${idx}`)?.scrollIntoView({
                          behavior: "smooth",
                          block: "center",
                        });
                      }}
                      className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-surface-border bg-surface-soft transition hover:border-ink"
                    >
                      <img
                        src={url}
                        alt={`${title} thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Vertical editorial photo grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {photos.map((url, idx) => (
                  <button
                    key={`tour-${url}-${idx}`}
                    id={`tour-photo-${idx}`}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className={`group overflow-hidden rounded-xl bg-surface-soft ${
                      idx % 3 === 0 ? "sm:col-span-2 aspect-[16/10]" : "aspect-[4/3]"
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${title} photo ${idx + 1}`}
                      className="h-full w-full object-cover transition duration-300 group-hover:brightness-95"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Single-photo lightbox with keyboard navigation */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close image viewer"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          <p className="absolute left-1/2 top-5 -translate-x-1/2 text-xs font-medium text-white/80">
            {lightboxIndex + 1} / {photos.length}
          </p>

          {photos.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((prev) =>
                  prev === null ? null : (prev - 1 + photos.length) % photos.length,
                )
              }
              aria-label="Previous photo"
              className="absolute left-4 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}

          <img
            src={photos[lightboxIndex]}
            alt={`${title} photo ${lightboxIndex + 1}`}
            className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain"
          />

          {photos.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % photos.length))
              }
              aria-label="Next photo"
              className="absolute right-4 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
