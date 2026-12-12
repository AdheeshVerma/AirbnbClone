import Link from "next/link";
import { Globe } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-surface-border bg-surface-soft">
      <div className="mx-auto max-w-[1800px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-8 pb-8 text-sm sm:grid-cols-3">
          <div className="space-y-2.5">
            <h3 className="font-semibold text-ink">Support</h3>
            <ul className="space-y-2 text-ink-muted">
              <li>Help Centre</li>
              <li>AirCover</li>
              <li>Cancellation options</li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <h3 className="font-semibold text-ink">Hosting</h3>
            <ul className="space-y-2 text-ink-muted">
              <li>
                <Link href="/host" className="hover:underline">
                  Airbnb your home
                </Link>
              </li>
              <li>Hosting resources</li>
              <li>Community forum</li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <h3 className="font-semibold text-ink">Airbnb</h3>
            <ul className="space-y-2 text-ink-muted">
              <li>
                <Link href="/" className="hover:underline">
                  Explore stays
                </Link>
              </li>
              <li>
                <Link href="/wishlists" className="hover:underline">
                  Wishlists
                </Link>
              </li>
              <li>
                <Link href="/trips" className="hover:underline">
                  Your trips
                </Link>
              </li>
              <li>Demo environment</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-surface-border pt-6 text-xs text-ink-muted">
          <p>© 2026 Airbnb Clone MVP · Privacy · Terms · Sitemap</p>
          <div className="flex items-center gap-4 font-semibold text-ink">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-4 w-4" aria-hidden="true" />
              English (IN)
            </span>
            <span>₹ INR</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
