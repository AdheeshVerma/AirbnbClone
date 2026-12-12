"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";

import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/features/notifications/api";
import type { NotificationItem } from "@/features/notifications/schemas";
import { formatShortDate } from "@/lib/format";
import { useCurrentUser } from "@/lib/user-context";

export function NotificationBell() {
  const router = useRouter();
  const { currentUser, isAuthenticated } = useCurrentUser();

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const refreshCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await fetchUnreadNotificationCount();
      setUnreadCount(res.unread_count);
    } catch {
      // Ignore transient network errors during badge polling.
    }
  }, [isAuthenticated]);

  const loadList = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const list = await fetchNotifications();
      setItems(list);
      setUnreadCount(list.filter((n) => !n.is_read).length);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void refreshCount();
  }, [refreshCount, currentUser?.id]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  if (!isAuthenticated) return null;

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void loadList();
  };

  const handleItemClick = async (item: NotificationItem) => {
    if (!item.is_read) {
      try {
        await markNotificationAsRead(item.id);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // Navigate regardless of read-ack network hiccup.
      }
    }
    setOpen(false);
    if (item.link_url) {
      router.push(item.link_url);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // Keep current unread state on failure.
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-surface-soft text-ink transition hover:bg-neutral-200/80"
      >
        <Bell className="h-[18px] w-[18px] stroke-[1.8]" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2.5 w-80 overflow-hidden rounded-2xl border border-surface-border bg-white shadow-[0_8px_28px_rgba(0,0,0,0.16)] sm:w-96">
          <div className="flex items-center justify-between border-b border-surface-border px-4 py-3">
            <h3 className="text-sm font-semibold text-ink">Notifications</h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand transition hover:opacity-80"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 2 }).map((_, idx) => (
                  <div key={idx} className="h-12 animate-pulse rounded-xl bg-surface-soft" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-ink-muted">
                You&apos;re all caught up — no notifications yet.
              </p>
            ) : (
              <div className="divide-y divide-surface-border">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleItemClick(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-surface-soft ${
                      !item.is_read ? "bg-brand-light/20" : ""
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        !item.is_read ? "bg-brand" : "bg-transparent"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-snug text-ink-muted">{item.message}</p>
                      <p className="mt-1 text-[10px] text-ink-subtle">
                        {formatShortDate(item.created_at.slice(0, 10))}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
