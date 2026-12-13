"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, X } from "lucide-react";

import type { BookingDetail } from "@/features/bookings/schemas";
import { formatShortDate } from "@/lib/format";

interface ChatMessage {
  id: string;
  senderRole: "guest" | "host";
  senderName: string;
  text: string;
  sentAt: string;
}

interface ReservationChatModalProps {
  booking: BookingDetail;
  viewerRole: "guest" | "host";
  viewerName: string;
  onClose: () => void;
}

const GUEST_QUICK_REPLIES = [
  "What time is check-in?",
  "Is parking available?",
  "Looking forward to our stay!",
] as const;

const HOST_QUICK_REPLIES = [
  "Check-in starts at 2:00 PM.",
  "Yes, free parking is available.",
  "Safe travels — reach out anytime!",
] as const;

function storageKey(bookingId: number): string {
  return `airbnb_mock_chat_booking_${bookingId}`;
}

function defaultSeedMessages(booking: BookingDetail): ChatMessage[] {
  return [
    {
      id: `seed-${booking.id}-1`,
      senderRole: "host",
      senderName: "Host",
      text: `Hi ${booking.guest.name.split(" ")[0]}! Thanks for booking ${booking.listing.title}. Let me know if you have any questions before check-in.`,
      sentAt: "10:00 AM",
    },
  ];
}

function formatTimeNow(): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());
}

export function ReservationChatModal({
  booking,
  viewerRole,
  viewerName,
  onClose,
}: ReservationChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey(booking.id));
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length > 0) {
        setMessages(parsed as ChatMessage[]);
      } else {
        setMessages(defaultSeedMessages(booking));
      }
    } catch {
      setMessages(defaultSeedMessages(booking));
    }
  }, [booking]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const next: ChatMessage[] = [
      ...messages,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        senderRole: viewerRole,
        senderName: viewerName,
        text: trimmed,
        sentAt: formatTimeNow(),
      },
    ];
    setMessages(next);
    setDraft("");
    try {
      window.localStorage.setItem(storageKey(booking.id), JSON.stringify(next));
    } catch {
      return;
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    sendMessage(draft);
  };

  const quickReplies = viewerRole === "host" ? HOST_QUICK_REPLIES : GUEST_QUICK_REPLIES;
  const headerTitle =
    viewerRole === "host" ? `Chat with ${booking.guest.name}` : "Message your host";

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={headerTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-pop flex h-[560px] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-surface-border bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-surface-border px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={booking.listing.image_url}
              alt={booking.listing.title}
              className="h-10 w-10 shrink-0 rounded-lg object-cover"
            />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-ink">{headerTitle}</h2>
              <p className="truncate text-xs text-ink-muted">
                {booking.listing.title} · {formatShortDate(booking.check_in)} –{" "}
                {formatShortDate(booking.check_out)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="rounded-full p-2 text-ink-muted transition hover:bg-surface-soft hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="border-b border-surface-border bg-surface-soft px-5 py-1.5 text-center text-[11px] text-ink-muted">
          Mock chat · saved locally in your browser (not real-time)
        </p>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {messages.map((msg) => {
            const isMine = msg.senderRole === viewerRole;
            return (
              <div key={msg.id} className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                <span className="mb-1 text-[10px] font-medium text-ink-muted">
                  {isMine ? "You" : msg.senderName} · {msg.sentAt}
                </span>
                <p
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-snug ${
                    isMine
                      ? "rounded-br-sm bg-ink text-white"
                      : "rounded-bl-sm bg-surface-soft text-ink"
                  }`}
                >
                  {msg.text}
                </p>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        <div className="border-t border-surface-border px-4 pb-3 pt-2.5">
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => sendMessage(reply)}
                className="rounded-full border border-surface-border px-2.5 py-1 text-[11px] font-medium text-ink-muted transition hover:border-ink hover:text-ink"
              >
                {reply}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 rounded-full border border-neutral-300 bg-transparent px-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
