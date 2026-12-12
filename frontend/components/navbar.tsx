"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, UserCircle2 } from "lucide-react";

import { useCurrentUser } from "@/lib/user-context";

export function Navbar() {
  const pathname = usePathname();
  const { users, currentUser, switchUser } = useCurrentUser();

  const navLinks = [
    { href: "/", label: "Explore" },
    { href: "/trips", label: "Trips" },
    { href: "/host", label: "Host" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-surface-border bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 text-brand transition hover:opacity-90"
          aria-label="Stayly home"
        >
          <Home className="h-7 w-7 stroke-[2.2]" />
          <span className="text-xl font-bold tracking-tight">stayly</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Primary navigation">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-surface-soft text-ink"
                    : "text-ink-muted hover:bg-surface-soft hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {users.length > 0 && currentUser ? (
            <label className="flex items-center gap-2 rounded-full border border-surface-border bg-white px-3 py-1.5 text-sm shadow-sm transition hover:shadow">
              <UserCircle2 className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span className="sr-only">Switch demo user</span>
              <select
                value={currentUser.id}
                onChange={(e) => switchUser(Number(e.target.value))}
                className="cursor-pointer bg-transparent text-xs font-medium text-ink focus:outline-none sm:text-sm"
                aria-label="Active demo user"
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.role})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="text-xs text-ink-muted">Demo mode</span>
          )}
        </div>
      </div>
    </header>
  );
}
