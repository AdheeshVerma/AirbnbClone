"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Minus, Navigation, Plus, Star, X } from "lucide-react";

import type { ListingSummary } from "@/features/listings/schemas";
import { formatCurrencyCents } from "@/lib/format";

interface StaticMapPanelProps {
  listings: ListingSummary[];
  locationLabel?: string;
  isNearby?: boolean;
  hoveredListingId?: number | null;
  onSelectPin?: (listingId: number | null) => void;
}

const PIN_SLOTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 24, y: 28 },
  { x: 64, y: 22 },
  { x: 42, y: 48 },
  { x: 76, y: 52 },
  { x: 18, y: 62 },
  { x: 52, y: 74 },
  { x: 34, y: 18 },
  { x: 80, y: 30 },
  { x: 60, y: 36 },
  { x: 28, y: 78 },
  { x: 72, y: 76 },
  { x: 46, y: 26 },
  { x: 16, y: 40 },
  { x: 84, y: 66 },
  { x: 38, y: 62 },
];

function computePinPositions(listings: ListingSummary[]): Map<number, { x: number; y: number }> {
  const positions = new Map<number, { x: number; y: number }>();
  listings.forEach((listing, index) => {
    const slot = PIN_SLOTS[index % PIN_SLOTS.length];
    const cycle = Math.floor(index / PIN_SLOTS.length);
    const jitterX = ((listing.id * 7) % 5) - 2 + cycle * 4;
    const jitterY = ((listing.id * 11) % 5) - 2 + cycle * 3;
    const x = Math.min(88, Math.max(12, slot.x + jitterX));
    const y = Math.min(84, Math.max(16, slot.y + jitterY));
    positions.set(listing.id, { x, y });
  });
  return positions;
}

export function StaticMapPanel({
  listings,
  locationLabel,
  isNearby = false,
  hoveredListingId = null,
  onSelectPin,
}: StaticMapPanelProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  const pinPositions = useMemo(() => computePinPositions(listings), [listings]);

  const activeListing = useMemo(
    () => listings.find((item) => item.id === selectedId) ?? null,
    [listings, selectedId],
  );

  const handlePinClick = (listingId: number) => {
    const next = selectedId === listingId ? null : listingId;
    setSelectedId(next);
    onSelectPin?.(next);
  };

  const title = isNearby
    ? "Stays near you"
    : locationLabel?.trim()
      ? locationLabel.trim()
      : "Map view";

  return (
    <aside
      aria-label={`Map showing ${title}`}
      className="animate-fade-in relative h-[380px] w-full overflow-hidden rounded-2xl border border-surface-border bg-[#e8edf2] shadow-sm dark:bg-[#191d24] lg:sticky lg:top-24 lg:h-[calc(100vh-140px)] lg:min-h-[460px]"
    >
      {/* Stylized static map SVG layer */}
      <div
        className="h-full w-full transition-transform duration-300 ease-out"
        style={{ transform: `scale(${zoomLevel})` }}
      >
        <svg
          viewBox="0 0 800 600"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
          aria-hidden="true"
        >
          {/* Base land */}
          <rect width="800" height="600" className="fill-[#eef2f5] dark:fill-[#1b2028]" />

          {/* Parks / green belts */}
          <path
            d="M40,60 Q140,20 220,90 T180,210 Q90,230 30,150 Z"
            className="fill-[#cfe8c9] dark:fill-[#1f3328]"
          />
          <path
            d="M540,340 Q650,310 740,390 T690,520 Q590,540 520,460 Z"
            className="fill-[#cfe8c9] dark:fill-[#1f3328]"
          />
          <ellipse cx="420" cy="140" rx="68" ry="38" className="fill-[#d7edd2] dark:fill-[#21362a]" />

          {/* River / waterfront */}
          <path
            d="M-20,470 C140,430 220,520 380,450 C520,390 610,270 830,240 L830,300 C630,330 550,440 400,505 C240,575 140,485 -20,525 Z"
            className="fill-[#bdddf7] dark:fill-[#1c3248]"
          />

          {/* Secondary street grid */}
          <g className="stroke-[#dfe5ea] dark:stroke-[#262d38]" strokeWidth="2">
            {Array.from({ length: 12 }).map((_, i) => (
              <line key={`h-${i}`} x1="0" y1={i * 55 + 20} x2="800" y2={i * 55 + 20} />
            ))}
            {Array.from({ length: 14 }).map((_, i) => (
              <line key={`v-${i}`} x1={i * 62 + 18} y1="0" x2={i * 62 + 18} y2="600" />
            ))}
          </g>

          {/* Major avenues / highways */}
          <g fill="none" strokeLinecap="round">
            <path
              d="M-10,160 Q210,145 410,220 T820,175"
              className="stroke-white dark:stroke-[#2f3745]"
              strokeWidth="10"
            />
            <path
              d="M200,-10 Q250,210 215,360 T275,610"
              className="stroke-white dark:stroke-[#2f3745]"
              strokeWidth="9"
            />
            <path
              d="M520,-10 Q480,190 540,340 T495,610"
              className="stroke-[#f7e7b8] dark:stroke-[#3b392b]"
              strokeWidth="8"
            />
            <path
              d="M-10,335 L820,305"
              className="stroke-[#f7e7b8] dark:stroke-[#3b392b]"
              strokeWidth="6"
            />
          </g>

          {/* Subtle district labels */}
          <g className="fill-[#64748b] text-[12px] font-semibold uppercase tracking-widest dark:fill-[#6b7280]">
            <text x="86" y="132">Central Park</text>
            <text x="345" y="290">Downtown</text>
            <text x="580" y="128">Northside</text>
            <text x="595" y="445">Greenbelt</text>
            <text x="90" y="425">Riverside</text>
          </g>
        </svg>
      </div>

      {/* Header location pill */}
      <div className="pointer-events-none absolute left-3.5 top-3.5 z-20 flex items-center gap-2 rounded-full border border-surface-border bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-md backdrop-blur">
        {isNearby ? (
          <Navigation className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
        ) : (
          <MapPin className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
        )}
        <span>{title}</span>
        <span className="font-normal text-ink-muted">· {listings.length} stays</span>
      </div>

      {/* Decorative zoom controls */}
      <div className="absolute right-3.5 top-3.5 z-20 flex flex-col overflow-hidden rounded-xl border border-surface-border bg-white/95 shadow-md backdrop-blur">
        <button
          type="button"
          onClick={() => setZoomLevel((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
          aria-label="Zoom in map"
          className="flex h-8 w-8 items-center justify-center border-b border-surface-border text-ink transition hover:bg-surface-soft"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoomLevel((z) => Math.max(0.95, Number((z - 0.15).toFixed(2))))}
          aria-label="Zoom out map"
          className="flex h-8 w-8 items-center justify-center text-ink transition hover:bg-surface-soft"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>

      {/* "You are here" pulse marker for Near me */}
      {isNearby && (
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
          title="Your approximate location"
        >
          <span className="absolute -inset-3 animate-ping rounded-full bg-blue-500/35" />
          <span className="relative block h-4 w-4 rounded-full border-2 border-white bg-blue-600 shadow-md" />
        </div>
      )}

      {/* Price map pins */}
      {listings.map((listing) => {
        const pos = pinPositions.get(listing.id) ?? { x: 50, y: 50 };
        const isActive = selectedId === listing.id || hoveredListingId === listing.id;
        return (
          <button
            key={listing.id}
            type="button"
            onClick={() => handlePinClick(listing.id)}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            aria-label={`${listing.title}, ${formatCurrencyCents(listing.price_per_night_cents)} per night`}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-md transition-all duration-150 ${
              isActive
                ? "z-30 scale-110 border-ink bg-ink text-white shadow-lg"
                : "z-10 border-surface-border bg-white text-ink hover:z-20 hover:scale-105 hover:border-ink"
            }`}
          >
            {formatCurrencyCents(listing.price_per_night_cents)}
          </button>
        );
      })}

      {/* Floating preview card when a pin is selected */}
      {activeListing && (
        <div className="animate-modal-pop absolute bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-[300px] -translate-x-1/2 overflow-hidden rounded-2xl border border-surface-border bg-white shadow-2xl">
          <button
            type="button"
            onClick={() => {
              setSelectedId(null);
              onSelectPin?.(null);
            }}
            aria-label="Close listing preview"
            className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <Link href={`/listing/${activeListing.id}`} className="flex gap-3 p-2.5">
            <img
              src={activeListing.image_url}
              alt={activeListing.title}
              className="h-20 w-24 shrink-0 rounded-xl object-cover"
            />
            <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
              <div>
                <p className="truncate text-xs font-semibold text-ink">
                  {activeListing.property_type} in {activeListing.city}
                </p>
                <p className="truncate text-[11px] text-ink-muted">{activeListing.title}</p>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-ink">
                  {formatCurrencyCents(activeListing.price_per_night_cents * 2)}{" "}
                  <span className="font-normal text-ink-muted">· 2 nights</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-0.5 text-ink">
                  <Star className="h-2.5 w-2.5 fill-ink" aria-hidden="true" />
                  {activeListing.review_count > 0 ? activeListing.rating.toFixed(2) : "New"}
                </span>
              </div>
            </div>
          </Link>
        </div>
      )}

      {/* Subtle attribution badge */}
      <span className="pointer-events-none absolute bottom-2 right-2.5 z-10 rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-medium text-ink-muted backdrop-blur dark:bg-black/40">
        Static preview map
      </span>
    </aside>
  );
}
