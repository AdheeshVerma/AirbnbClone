"use client";

import { useState, type FormEvent } from "react";
import { RotateCcw, Search } from "lucide-react";

import { PROPERTY_TYPES } from "@/features/listings/schemas";

export interface FilterFormValues {
  location: string;
  minPrice: string;
  maxPrice: string;
  guests: string;
  propertyType: string;
}

interface SearchFiltersProps {
  initialValues: FilterFormValues;
  onApply: (values: FilterFormValues) => void;
  onReset: () => void;
}

export function SearchFilters({ initialValues, onApply, onReset }: SearchFiltersProps) {
  const [location, setLocation] = useState(initialValues.location);
  const [minPrice, setMinPrice] = useState(initialValues.minPrice);
  const [maxPrice, setMaxPrice] = useState(initialValues.maxPrice);
  const [guests, setGuests] = useState(initialValues.guests);
  const [propertyType, setPropertyType] = useState(initialValues.propertyType);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onApply({ location, minPrice, maxPrice, guests, propertyType });
  };

  const handleTypeSelect = (type: string) => {
    const nextType = propertyType === type ? "" : type;
    setPropertyType(nextType);
    onApply({ location, minPrice, maxPrice, guests, propertyType: nextType });
  };

  const handleReset = () => {
    setLocation("");
    setMinPrice("");
    setMaxPrice("");
    setGuests("");
    setPropertyType("");
    onReset();
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-surface-border bg-white p-3 shadow-sm sm:grid-cols-2 lg:grid-cols-12"
      >
        <div className="lg:col-span-4">
          <label htmlFor="filter-location" className="block text-[11px] font-semibold text-ink">
            Where
          </label>
          <input
            id="filter-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City, country, or stay name"
            className="mt-0.5 w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-min-price" className="block text-[11px] font-semibold text-ink">
            Min price ($)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Any"
            className="mt-0.5 w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-max-price" className="block text-[11px] font-semibold text-ink">
            Max price ($)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Any"
            className="mt-0.5 w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-guests" className="block text-[11px] font-semibold text-ink">
            Guests
          </label>
          <input
            id="filter-guests"
            type="number"
            min="1"
            max="32"
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            placeholder="Any guests"
            className="mt-0.5 w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
          />
        </div>

        <div className="flex items-end gap-2 lg:col-span-2">
          <button
            type="submit"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset filters"
            className="rounded-xl border border-surface-border p-2 text-ink-muted transition hover:bg-surface-soft hover:text-ink"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Property types">
        <button
          type="button"
          onClick={() => handleTypeSelect("")}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
            propertyType === ""
              ? "border-ink bg-ink text-white"
              : "border-surface-border bg-white text-ink-muted hover:border-ink hover:text-ink"
          }`}
        >
          All stays
        </button>
        {PROPERTY_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => handleTypeSelect(type)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              propertyType === type
                ? "border-ink bg-ink text-white"
                : "border-surface-border bg-white text-ink-muted hover:border-ink hover:text-ink"
            }`}
          >
            {type}
          </button>
        ))}
      </div>
    </div>
  );
}
