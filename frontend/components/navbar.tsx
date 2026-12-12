"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Globe, HelpCircle, LogOut, Menu, Moon, Sun, User } from "lucide-react";

import { NotificationBell } from "@/components/notification-bell";
import { useTheme } from "@/lib/theme-context";
import { useToast } from "@/lib/toast-context";
import { useCurrentUser } from "@/lib/user-context";

function AirbnbMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="h-8 w-8 text-brand"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M16 1c2.008 0 3.463.963 4.751 3.269l.533 1.025c1.954 3.83 6.114 12.54 7.1 14.836l.145.353c.667 1.591.91 2.472.96 3.396l.01.415.001.228c0 4.062-2.877 6.478-6.357 6.478-2.224 0-4.556-1.258-6.709-3.386l-.257-.26-.172-.179h-.011l-.176.185c-2.044 2.1-4.267 3.42-6.414 3.615l-.28.019-.267.006C5.377 31 2.5 28.584 2.5 24.522l.005-.469c.026-.928.23-1.768.83-3.244l.216-.524c.966-2.298 6.083-12.989 7.707-16.034C12.537 1.963 13.992 1 16 1zm0 2c-1.239 0-2.053.539-2.987 2.21l-.523 1.008c-1.926 3.776-6.06 12.43-7.031 14.692l-.345.836c-.427 1.071-.573 1.655-.605 2.24l-.009.33v.206C4.5 27.395 6.411 29 8.857 29c1.773 0 3.87-1.236 5.831-3.354-2.295-2.938-3.855-6.45-3.855-8.91 0-2.913 1.933-5.386 5.178-5.42 3.223.034 5.156 2.507 5.156 5.42 0 2.456-1.555 5.96-3.855 8.907C19.277 27.766 21.37 29 23.142 29c2.447 0 4.358-1.605 4.358-4.478l-.004-.411c-.019-.672-.17-1.296-.714-2.62l-.248-.6c-1.065-2.478-5.806-12.502-7.405-15.628C18.053 3.539 17.24 3 16 3zm.01 10.316c-2.01.021-3.177 1.514-3.177 3.42 0 1.797 1.18 4.58 2.955 7.044l.21.287.174-.234c1.73-2.385 2.898-5.066 2.989-6.875l.006-.221c0-1.906-1.167-3.4-3.156-3.421h-.001z" />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();
  const { currentUser, isAuthenticated, openAuthModal, logoutUser } = useCurrentUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logoutUser();
    toast.info("You have been logged out.");
    if (pathname.startsWith("/trips") || pathname.startsWith("/host")) {
      router.push("/");
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-surface-border bg-surface transition-colors">
      <div className="mx-auto flex h-20 max-w-[1800px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Belo logo mark + desktop wordmark matching airbnb.co.in */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-1.5 text-brand transition hover:opacity-90"
          aria-label="Airbnb home"
        >
          <AirbnbMark />
          <span className="hidden text-[21px] font-bold tracking-tight lg:inline">airbnb</span>
        </Link>

        {/* Center nav tabs matching airbnb.co.in */}
        <nav className="hidden items-center gap-6 sm:flex lg:gap-8" aria-label="Primary categories">
          <Link
            href="/"
            className={`flex items-center gap-2 border-b-[3px] pb-2 text-[14px] font-semibold transition ${
              pathname === "/" || pathname.startsWith("/listing")
                ? "border-ink text-ink"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            <span className="text-xl leading-none" aria-hidden="true">
              🌍
            </span>
            All
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 border-b-[3px] border-transparent pb-2 text-[14px] font-medium text-ink-muted transition hover:text-ink"
          >
            <span className="text-xl leading-none" aria-hidden="true">
              🏡
            </span>
            Homes
          </Link>
          <span
            className="flex cursor-default items-center gap-2 border-b-[3px] border-transparent pb-2 text-[14px] font-medium text-ink-muted"
            title="Coming soon"
          >
            <span className="text-xl leading-none" aria-hidden="true">
              🎈
            </span>
            Experiences
          </span>
          <span
            className="flex cursor-default items-center gap-2 border-b-[3px] border-transparent pb-2 text-[14px] font-medium text-ink-muted"
            title="Coming soon"
          >
            <span className="text-xl leading-none" aria-hidden="true">
              🛎️
            </span>
            Services
          </span>
        </nav>

        {/* Circular action buttons matching airbnb.co.in + dark mode toggle */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-soft text-ink transition hover:bg-neutral-200/80"
          >
            {isDark ? (
              <Sun className="h-[18px] w-[18px] stroke-[1.8]" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px] stroke-[1.8]" aria-hidden="true" />
            )}
          </button>

          <NotificationBell />

          <button
            type="button"
            onClick={() =>
              isAuthenticated ? router.push(currentUser?.role === "host" ? "/host" : "/trips") : openAuthModal("login", "guest")
            }
            aria-label={isAuthenticated ? "View account" : "Log in"}
            className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-surface-soft text-ink transition hover:bg-neutral-200/80"
          >
            {currentUser?.avatar_url ? (
              <img
                src={currentUser.avatar_url}
                alt={currentUser.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-[18px] w-[18px] stroke-[1.8]" aria-hidden="true" />
            )}
          </button>

          {/* Hamburger menu button & dropdown matching screenshot */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-soft text-ink transition hover:bg-neutral-200/80"
            >
              <Menu className="h-[18px] w-[18px] stroke-[1.8]" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2.5 w-64 overflow-hidden rounded-2xl border border-surface-border bg-white py-2 shadow-[0_8px_28px_rgba(0,0,0,0.16)]"
              >
                {isAuthenticated && currentUser && (
                  <>
                    <div className="border-b border-surface-border px-4 py-3">
                      <p className="truncate text-sm font-semibold text-ink">{currentUser.name}</p>
                      <p className="truncate text-xs text-ink-muted">{currentUser.email}</p>
                      <span className="mt-1 inline-block rounded-full bg-surface-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink">
                        {currentUser.role}
                      </span>
                    </div>
                    <Link
                      href="/wishlists"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-soft"
                    >
                      Wishlists
                    </Link>
                    <Link
                      href="/trips"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-soft"
                    >
                      Trips
                    </Link>
                    <Link
                      href="/host"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-soft"
                    >
                      Host dashboard
                    </Link>
                    <div className="my-1 border-t border-surface-border" />
                  </>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    toggleTheme();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink transition hover:bg-surface-soft"
                >
                  {isDark ? (
                    <Sun className="h-4 w-4 text-ink" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 text-ink" aria-hidden="true" />
                  )}
                  {isDark ? "Light mode" : "Dark mode"}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink transition hover:bg-surface-soft"
                >
                  <Globe className="h-4 w-4 text-ink" aria-hidden="true" />
                  Languages &amp; currency
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink transition hover:bg-surface-soft"
                >
                  <HelpCircle className="h-4 w-4 text-ink" aria-hidden="true" />
                  Help Centre
                </button>

                <div className="my-1 border-t border-surface-border" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    if (isAuthenticated && currentUser?.role === "host") {
                      router.push("/host");
                    } else {
                      openAuthModal("login", "host");
                    }
                  }}
                  className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition hover:bg-surface-soft"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">Become a host</p>
                    <p className="text-xs leading-snug text-ink-muted">
                      It&apos;s easy to start hosting and earn extra income.
                    </p>
                  </div>
                  <span className="shrink-0 text-2xl leading-none" aria-hidden="true">
                    🧑‍💼
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="block w-full px-4 py-2 text-left text-sm text-ink transition hover:bg-surface-soft"
                >
                  Refer a host
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="block w-full px-4 py-2 text-left text-sm text-ink transition hover:bg-surface-soft"
                >
                  Find a co-host
                </button>

                <div className="my-1 border-t border-surface-border" />

                {isAuthenticated ? (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        openAuthModal("login", currentUser?.role === "host" ? "guest" : "host");
                      }}
                      className="block w-full px-4 py-2.5 text-left text-sm text-ink transition hover:bg-surface-soft"
                    >
                      Switch account
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Log out
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      openAuthModal("login", "guest");
                    }}
                    className="block w-full px-4 py-2.5 text-left text-sm font-semibold text-ink transition hover:bg-surface-soft"
                  >
                    Log in or sign up
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
