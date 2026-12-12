"use client";

import { useState } from "react";

const DESTINATIONS = [
  {
    name: "Dubai",
    tagline: "Prime beach spot",
    image:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Bangkok",
    tagline: "Vibrant nightlife",
    image:
      "https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Tokyo",
    tagline: "Epic architecture",
    image:
      "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Vancouver",
    tagline: "For nature lovers",
    image:
      "https://images.unsplash.com/photo-1559511260-66a654ae982a?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Osaka",
    tagline: "World-class dining",
    image:
      "https://images.unsplash.com/photo-1590559899731-a382839e5549?auto=format&fit=crop&w=600&q=80",
  },
] as const;

const INSPIRATION_TABS = [
  "Popular",
  "Arts & culture",
  "Beach",
  "Mountains",
  "Outdoors",
  "Things to do",
] as const;

const INSPIRATION_LINKS: Record<
  (typeof INSPIRATION_TABS)[number],
  Array<{ city: string; type: string }>
> = {
  Popular: [
    { city: "Cleveland", type: "House rentals" },
    { city: "Amsterdam", type: "House rentals" },
    { city: "Gulf Shores", type: "Holiday rentals" },
    { city: "Kauai", type: "Monthly Rentals" },
    { city: "Whistler", type: "Monthly Rentals" },
    { city: "Philadelphia", type: "Monthly Rentals" },
    { city: "Barcelona", type: "Holiday rentals" },
    { city: "St. Petersburg", type: "Villa rentals" },
    { city: "Tokyo", type: "Villa rentals" },
    { city: "Galveston", type: "Monthly Rentals" },
  ],
  "Arts & culture": [
    { city: "Kyoto", type: "Heritage stays" },
    { city: "Florence", type: "Apartment rentals" },
    { city: "Prague", type: "Loft rentals" },
    { city: "Lisbon", type: "City apartments" },
  ],
  Beach: [
    { city: "Positano", type: "Cliffside villas" },
    { city: "Goa", type: "Beach cottages" },
    { city: "Maui", type: "Oceanfront homes" },
    { city: "Bali", type: "Pool villas" },
  ],
  Mountains: [
    { city: "Shimla", type: "Mountain flats" },
    { city: "Manali", type: "Timber cabins" },
    { city: "Aspen", type: "Ski lodges" },
    { city: "Lake Tahoe", type: "A-frame cabins" },
  ],
  Outdoors: [
    { city: "Joshua Tree", type: "Desert retreats" },
    { city: "Big Sur", type: "Coastal homes" },
    { city: "Tromsø", type: "Glass houses" },
    { city: "Ubud", type: "Jungle villas" },
  ],
  "Things to do": [
    { city: "New York", type: "Food & culture" },
    { city: "Austin", type: "Live music stays" },
    { city: "Savannah", type: "Historic walks" },
    { city: "Tokyo", type: "Neighborhood tours" },
  ],
};

export function ExploreExtras({ onSelectCity }: { onSelectCity: (city: string) => void }) {
  const [activeTab, setActiveTab] = useState<(typeof INSPIRATION_TABS)[number]>("Popular");
  const links = INSPIRATION_LINKS[activeTab];

  return (
    <div className="space-y-12 pt-4">
      {/* Destinations for you */}
      <section className="space-y-4">
        <h2 className="text-[20px] font-semibold tracking-tight text-ink">
          Destinations for you
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {DESTINATIONS.map((dest) => (
            <button
              key={dest.name}
              type="button"
              onClick={() => onSelectCity(dest.name)}
              className="group text-left focus:outline-none"
            >
              <div className="aspect-square overflow-hidden rounded-xl bg-surface-soft">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <p className="mt-2 text-[14px] font-semibold text-ink">{dest.name}</p>
              <p className="text-[12px] text-ink-muted">{dest.tagline}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Inspiration for future getaways */}
      <section className="space-y-5 border-t border-surface-border pt-8">
        <h2 className="text-[20px] font-semibold tracking-tight text-ink">
          Inspiration for future getaways
        </h2>

        <div className="flex items-center gap-6 overflow-x-auto border-b border-surface-border text-sm">
          {INSPIRATION_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 border-b-2 pb-3 font-medium transition ${
                activeTab === tab
                  ? "border-ink font-semibold text-ink"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 md:grid-cols-5">
          {links.map((item) => (
            <button
              key={`${item.city}-${item.type}`}
              type="button"
              onClick={() => onSelectCity(item.city)}
              className="text-left transition hover:opacity-75"
            >
              <p className="text-[13px] font-semibold text-ink">{item.city}</p>
              <p className="text-[12px] text-ink-muted">{item.type}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
