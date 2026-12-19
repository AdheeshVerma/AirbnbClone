"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, X } from "lucide-react";

export function AssessmentDisclaimerModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assessment-disclaimer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="animate-modal-pop relative w-full max-w-md overflow-hidden rounded-3xl border border-surface-border bg-white p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close notice"
          className="absolute right-4 top-4 rounded-full p-2 text-ink-muted transition hover:bg-surface-soft hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-brand dark:bg-rose-500/15">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>

          <span className="mt-3 rounded-full border border-surface-border bg-surface-soft px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            Assessment Demo
          </span>

          <h2
            id="assessment-disclaimer-title"
            className="mt-3 text-xl font-semibold tracking-tight text-ink"
          >
            Arcfront Assessment Project
          </h2>

          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
            This is an <strong className="font-semibold text-ink">assessment project for Arcfront</strong>{" "}
            and is <strong className="font-semibold text-ink">not the official Airbnb website</strong>.
            Listings, bookings, payments, and chats are for demonstration purposes only.
          </p>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-6 w-full rounded-xl bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95 active:scale-[0.99]"
          >
            I understand, continue
          </button>
        </div>
      </div>
    </div>
  );
}
