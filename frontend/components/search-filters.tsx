"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Minus,
  Mountain,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  Trees,
  Waves,
} from "lucide-react";

export interface FilterFormValues {
  location: string;
  minPrice: string;
  maxPrice: string;
  guests: string;
  propertyType: string;
  checkIn?: string;
  checkOut?: string;
  nearby?: boolean;
}

interface SearchFiltersProps {
  initialValues: FilterFormValues;
  onApply: (values: FilterFormValues) => void;
  onReset: () => void;
}

type ActivePopover = "where" | "when" | "who" | null;

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"] as const;
const FLEX_OPTIONS = [
  "Exact dates",
  "± 1 day",
  "± 2 days",
  "± 3 days",
  "± 7 days",
  "± 14 days",
] as const;

const SUGGESTED_DESTINATIONS = [
  {
    query: "",
    title: "Nearby",
    subtitle: "Find what's around you",
    icon: Navigation,
    bg: "bg-blue-50",
    color: "text-blue-600",
  },
  {
    query: "Big Sur",
    title: "Big Sur, California",
    subtitle: "Coastal views & redwoods",
    icon: Waves,
    bg: "bg-emerald-50",
    color: "text-emerald-600",
  },
  {
    query: "Lake Tahoe",
    title: "Lake Tahoe, California",
    subtitle: "For nature lovers",
    icon: Mountain,
    bg: "bg-amber-50",
    color: "text-amber-600",
  },
  {
    query: "New York",
    title: "New York, New York",
    subtitle: "Iconic city stays",
    icon: Building2,
    bg: "bg-rose-50",
    color: "text-rose-500",
  },
  {
    query: "Kyoto",
    title: "Kyoto, Japan",
    subtitle: "A hidden gem",
    icon: Trees,
    bg: "bg-green-50",
    color: "text-green-600",
  },
  {
    query: "Austin",
    title: "Austin, Texas",
    subtitle: "Great for weekend getaways",
    icon: Sun,
    bg: "bg-pink-50",
    color: "text-pink-600",
  },
] as const;

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function formatCompactDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function MonthGrid({
  year,
  monthIndex,
  todayIso,
  checkIn,
  checkOut,
  onSelectDate,
}: {
  year: number;
  monthIndex: number;
  todayIso: string;
  checkIn: string;
  checkOut: string;
  onSelectDate: (iso: string) => void;
}) {
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthIndex, 1)));

  const firstDayOfWeek = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="min-w-[240px] flex-1">
      <h3 className="mb-4 text-center text-sm font-semibold text-ink">{monthLabel}</h3>
      <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-medium text-ink-muted">
        {WEEKDAYS.map((day, idx) => (
          <span key={`${day}-${idx}`}>{day}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {cells.map((day, idx) => {
          if (day === null) return <span key={`empty-${idx}`} />;
          const iso = toIsoDate(year, monthIndex, day);
          const isPast = iso < todayIso;
          const isStart = iso === checkIn;
          const isEnd = iso === checkOut;
          const isInRange = Boolean(checkIn && checkOut && iso > checkIn && iso < checkOut);

          return (
            <button
              key={iso}
              type="button"
              disabled={isPast}
              onClick={() => onSelectDate(iso)}
              className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full font-medium transition ${
                isPast
                  ? "cursor-not-allowed text-neutral-300"
                  : isStart || isEnd
                    ? "bg-ink font-semibold text-white"
                    : isInRange
                      ? "bg-surface-soft text-ink"
                      : "text-ink hover:border hover:border-ink"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GuestStepperRow({
  title,
  subtitle,
  underlineSubtitle = false,
  value,
  min = 0,
  onChange,
}: {
  title: string;
  subtitle: string;
  underlineSubtitle?: boolean;
  value: number;
  min?: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <p className="text-[15px] font-semibold text-ink">{title}</p>
        <p
          className={`text-[13px] text-ink-muted ${
            underlineSubtitle ? "underline underline-offset-2" : ""
          }`}
        >
          {subtitle}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`Decrease ${title.toLowerCase()}`}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-ink-muted transition hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-5 text-center text-sm font-medium text-ink">{value}</span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          aria-label={`Increase ${title.toLowerCase()}`}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-ink-muted transition hover:border-ink hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function SearchFilters({ initialValues, onApply, onReset }: SearchFiltersProps) {
  const initialGuestsNum = Number(initialValues.guests) || 0;
  const [location, setLocation] = useState(initialValues.location);
  const [nearby, setNearby] = useState(Boolean(initialValues.nearby));
  const [checkIn, setCheckIn] = useState(initialValues.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(initialValues.checkOut ?? "");
  const [minPrice, setMinPrice] = useState(initialValues.minPrice);
  const [maxPrice, setMaxPrice] = useState(initialValues.maxPrice);
  const [propertyType, setPropertyType] = useState(initialValues.propertyType);

  const [adults, setAdults] = useState(initialGuestsNum);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [pets, setPets] = useState(0);

  const [activePopover, setActivePopover] = useState<ActivePopover>(null);
  const [calendarMode, setCalendarMode] = useState<"dates" | "flexible">("dates");
  const [flexOption, setFlexOption] = useState<string>("Exact dates");
  const [showPriceFilters, setShowPriceFilters] = useState(
    Boolean(initialValues.minPrice || initialValues.maxPrice),
  );

  const containerRef = useRef<HTMLFormElement>(null);

  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(
    () => toIsoDate(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
    [today],
  );

  const [baseMonthOffset, setBaseMonthOffset] = useState(0);

  const leftDate = useMemo(
    () => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + baseMonthOffset, 1)),
    [today, baseMonthOffset],
  );
  const rightDate = useMemo(
    () => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + baseMonthOffset + 1, 1)),
    [today, baseMonthOffset],
  );

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setActivePopover(null);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const totalGuests = adults + children;

  const handleSelectDate = (iso: string) => {
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(iso);
      setCheckOut("");
    } else if (iso <= checkIn) {
      setCheckIn(iso);
      setCheckOut("");
    } else {
      setCheckOut(iso);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActivePopover(null);
    onApply({
      location,
      minPrice,
      maxPrice,
      guests: totalGuests > 0 ? String(totalGuests) : "",
      propertyType,
      checkIn,
      checkOut,
      nearby: location.trim() ? false : nearby,
    });
  };

  const handleNearMe = () => {
    setLocation("");
    setNearby(true);
    setActivePopover(null);
    onApply({
      location: "",
      minPrice,
      maxPrice,
      guests: totalGuests > 0 ? String(totalGuests) : "",
      propertyType,
      checkIn,
      checkOut,
      nearby: true,
    });
  };

  const handleReset = () => {
    setLocation("");
    setNearby(false);
    setCheckIn("");
    setCheckOut("");
    setMinPrice("");
    setMaxPrice("");
    setAdults(0);
    setChildren(0);
    setInfants(0);
    setPets(0);
    setPropertyType("");
    setFlexOption("Exact dates");
    setActivePopover(null);
    onReset();
  };

  const dateDisplay = checkIn
    ? checkOut
      ? `${formatCompactDate(checkIn)} – ${formatCompactDate(checkOut)}`
      : `${formatCompactDate(checkIn)} – Add end`
    : "Add dates";

  const guestsDisplayParts: string[] = [];
  if (totalGuests > 0) {
    guestsDisplayParts.push(`${totalGuests} ${totalGuests === 1 ? "guest" : "guests"}`);
  }
  if (infants > 0) {
    guestsDisplayParts.push(`${infants} ${infants === 1 ? "infant" : "infants"}`);
  }
  if (pets > 0) {
    guestsDisplayParts.push(`${pets} ${pets === 1 ? "pet" : "pets"}`);
  }
  const guestsDisplay = guestsDisplayParts.length > 0 ? guestsDisplayParts.join(", ") : "Add guests";

  return (
    <div className="space-y-3">
      {/* 3-segment Airbnb India pill search bar with Where / When / Who popovers */}
      <form ref={containerRef} onSubmit={handleSubmit} className="relative mx-auto max-w-[850px]">
        <div
          className={`flex flex-col divide-y divide-surface-border rounded-3xl border border-neutral-200 transition sm:flex-row sm:items-center sm:divide-x sm:divide-y-0 sm:rounded-full ${
            activePopover
              ? "bg-surface-soft shadow-[0_6px_20px_rgba(0,0,0,0.12)]"
              : "bg-white shadow-[0_3px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_5px_16px_rgba(0,0,0,0.12)]"
          }`}
        >
          {/* Where */}
          <label
            className={`block flex-[1.3] cursor-text rounded-full px-6 py-3 transition ${
              activePopover === "where"
                ? "bg-white shadow-[0_6px_16px_rgba(0,0,0,0.14)]"
                : "hover:bg-neutral-100/80"
            }`}
          >
            <span className="block text-[11px] font-semibold text-ink">Where</span>
            <input
              id="filter-location"
              type="text"
              value={location}
              onFocus={() => setActivePopover("where")}
              onChange={(e) => {
                setLocation(e.target.value);
                if (nearby) setNearby(false);
                setActivePopover("where");
              }}
              placeholder={nearby ? "Nearby stays" : "Search destinations"}
              className="mt-0.5 w-full bg-transparent text-[13px] text-ink placeholder:text-ink-muted focus:outline-none"
            />
          </label>

          {/* When */}
          <button
            type="button"
            onClick={() => setActivePopover((prev) => (prev === "when" ? null : "when"))}
            className={`block flex-1 rounded-full px-6 py-3 text-left transition ${
              activePopover === "when"
                ? "bg-white shadow-[0_6px_16px_rgba(0,0,0,0.14)]"
                : "hover:bg-neutral-100/80"
            }`}
          >
            <span className="block text-[11px] font-semibold text-ink">When</span>
            <span
              className={`mt-0.5 block truncate text-[13px] ${
                checkIn ? "font-medium text-ink" : "text-ink-muted"
              }`}
            >
              {dateDisplay}
            </span>
          </button>

          {/* Who + Search button */}
          <div
            className={`flex flex-[1.1] items-center justify-between gap-2 rounded-full pl-6 pr-2 py-2 transition ${
              activePopover === "who"
                ? "bg-white shadow-[0_6px_16px_rgba(0,0,0,0.14)]"
                : "hover:bg-neutral-100/80"
            }`}
          >
            <button
              type="button"
              onClick={() => setActivePopover((prev) => (prev === "who" ? null : "who"))}
              className="min-w-0 flex-1 py-1 text-left"
            >
              <span className="block text-[11px] font-semibold text-ink">Who</span>
              <span
                className={`mt-0.5 block truncate text-[13px] ${
                  guestsDisplayParts.length > 0 ? "font-medium text-ink" : "text-ink-muted"
                }`}
              >
                {guestsDisplay}
              </span>
            </button>

            <button
              type="submit"
              aria-label="Search stays"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] text-sm font-semibold text-white transition hover:opacity-95 px-5 sm:px-0 sm:w-12"
            >
              <Search className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              <span className="sm:hidden">Search</span>
            </button>
          </div>
        </div>

        {/* Suggested destinations popover */}
        {activePopover === "where" && (
          <div className="absolute left-0 top-[calc(100%+12px)] z-30 w-full max-w-[400px] overflow-hidden rounded-[28px] border border-surface-border bg-white p-4 shadow-[0_12px_32px_rgba(0,0,0,0.16)]">
            <p className="px-3 pb-2 text-xs font-semibold text-ink">Suggested destinations</p>
            <div className="max-h-[380px] overflow-y-auto">
              {SUGGESTED_DESTINATIONS.map(({ query, title, subtitle, icon: Icon, bg, color }) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => {
                    if (title === "Nearby") {
                      handleNearMe();
                      return;
                    }
                    setLocation(query);
                    setNearby(false);
                    setActivePopover("when");
                  }}
                  className="flex w-full items-center gap-3.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-surface-soft"
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${bg} ${color}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{title}</p>
                    <p className="truncate text-xs text-ink-muted">{subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Dual-month calendar popover */}
        {activePopover === "when" && (
          <div className="absolute left-0 right-0 top-[calc(100%+12px)] z-30 rounded-[32px] border border-surface-border bg-white p-6 shadow-[0_12px_32px_rgba(0,0,0,0.16)] sm:p-8">
            <div className="mb-6 flex justify-center">
              <div className="inline-flex rounded-full bg-surface-soft p-1">
                <button
                  type="button"
                  onClick={() => setCalendarMode("dates")}
                  className={`rounded-full px-6 py-2 text-xs font-semibold transition ${
                    calendarMode === "dates" ? "bg-white text-ink shadow-sm" : "text-ink-muted"
                  }`}
                >
                  Dates
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarMode("flexible")}
                  className={`rounded-full px-6 py-2 text-xs font-semibold transition ${
                    calendarMode === "flexible" ? "bg-white text-ink shadow-sm" : "text-ink-muted"
                  }`}
                >
                  Flexible
                </button>
              </div>
            </div>

            {calendarMode === "dates" ? (
              <>
                <div className="relative flex flex-col gap-8 md:flex-row md:gap-10">
                  <button
                    type="button"
                    disabled={baseMonthOffset === 0}
                    onClick={() => setBaseMonthOffset((prev) => Math.max(0, prev - 1))}
                    aria-label="Previous month"
                    className="absolute left-0 top-0 rounded-full p-1.5 text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setBaseMonthOffset((prev) => prev + 1)}
                    aria-label="Next month"
                    className="absolute right-0 top-0 rounded-full p-1.5 text-ink transition hover:bg-surface-soft"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  <MonthGrid
                    year={leftDate.getUTCFullYear()}
                    monthIndex={leftDate.getUTCMonth()}
                    todayIso={todayIso}
                    checkIn={checkIn}
                    checkOut={checkOut}
                    onSelectDate={handleSelectDate}
                  />
                  <div className="hidden md:block md:flex-1">
                    <MonthGrid
                      year={rightDate.getUTCFullYear()}
                      monthIndex={rightDate.getUTCMonth()}
                      todayIso={todayIso}
                      checkIn={checkIn}
                      checkOut={checkOut}
                      onSelectDate={handleSelectDate}
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-5">
                  <div className="flex flex-wrap items-center gap-2">
                    {FLEX_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setFlexOption(option)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                          flexOption === option
                            ? "border-ink bg-surface-soft text-ink"
                            : "border-neutral-300 bg-white text-ink-muted hover:border-ink hover:text-ink"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>

                  {(checkIn || checkOut) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCheckIn("");
                        setCheckOut("");
                      }}
                      className="text-xs font-semibold text-ink underline underline-offset-2 hover:opacity-75"
                    >
                      Clear dates
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="py-6 text-center text-sm text-ink-muted">
                <p className="font-semibold text-ink">How long would you like to stay?</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {["Weekend", "Week", "Month"].map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setCalendarMode("dates")}
                      className="rounded-full border border-neutral-300 px-5 py-2 text-xs font-medium text-ink transition hover:border-ink"
                    >
                      {len}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Guest stepper popover */}
        {activePopover === "who" && (
          <div className="absolute right-0 top-[calc(100%+12px)] z-30 w-full max-w-[390px] rounded-[28px] border border-surface-border bg-white px-7 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.16)]">
            <div className="divide-y divide-surface-border">
              <GuestStepperRow
                title="Adults"
                subtitle="Ages 13 or above"
                value={adults}
                onChange={setAdults}
              />
              <GuestStepperRow
                title="Children"
                subtitle="Ages 2–12"
                value={children}
                onChange={setChildren}
              />
              <GuestStepperRow
                title="Infants"
                subtitle="Under 2"
                value={infants}
                onChange={setInfants}
              />
              <GuestStepperRow
                title="Pets"
                subtitle="Bringing a service animal?"
                underlineSubtitle
                value={pets}
                onChange={setPets}
              />
            </div>
          </div>
        )}

        {/* Compact quick actions + optional price controls */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleNearMe}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition ${
              nearby
                ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                : "border-neutral-300 bg-white text-ink-muted hover:border-ink hover:text-ink"
            }`}
          >
            <Navigation className="h-3 w-3" aria-hidden="true" />
            Near me
          </button>

          {(showPriceFilters ||
            Boolean(
              location ||
                nearby ||
                minPrice ||
                maxPrice ||
                totalGuests > 0 ||
                propertyType ||
                checkIn ||
                checkOut,
            )) && (
            <>
              <button
                type="button"
                onClick={() => setShowPriceFilters((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                  showPriceFilters
                    ? "border-ink bg-surface-soft text-ink"
                    : "border-neutral-300 bg-white text-ink-muted hover:border-ink hover:text-ink"
                }`}
              >
                <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                Price filter
              </button>

              {showPriceFilters && (
                <>
                  <label className="flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 py-1 text-xs">
                    <span className="font-semibold text-ink">Min ($)</span>
                    <input
                      id="filter-min-price"
                      type="text"
                      inputMode="numeric"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="Any"
                      className="w-14 bg-transparent text-ink placeholder:text-ink-muted focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 py-1 text-xs">
                    <span className="font-semibold text-ink">Max ($)</span>
                    <input
                      id="filter-max-price"
                      type="text"
                      inputMode="numeric"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="Any"
                      className="w-14 bg-transparent text-ink placeholder:text-ink-muted focus:outline-none"
                    />
                  </label>
                </>
              )}

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-medium text-ink-muted transition hover:border-ink hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Clear
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
}
