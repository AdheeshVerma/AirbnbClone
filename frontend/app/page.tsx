"use client";

import { useEffect, useState } from "react";

import { fetchHealth } from "@/features/users/api";
import type { HealthResponse } from "@/features/users/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch((err) => {
        if (active) setError(getUserFacingErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-2xl py-16 text-center">
      <h1 className="text-3xl font-bold tracking-tight text-ink">Stayly Foundation Ready</h1>
      <p className="mt-3 text-ink-muted">
        Next.js frontend and FastAPI backend are connected through the centralized API client.
      </p>
      <div className="mt-6 rounded-2xl border border-surface-border bg-surface-soft p-6">
        {loading ? (
          <p className="text-sm text-ink-muted">Checking backend status...</p>
        ) : error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : health ? (
          <div className="space-y-1 text-sm text-ink">
            <p>
              API status: <span className="font-semibold text-emerald-700">{health.status}</span>
            </p>
            <p>
              Database: <span className="font-semibold">{health.database}</span>
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
