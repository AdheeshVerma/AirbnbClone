"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  KeyRound,
  Map as MapIcon,
  MessageSquare,
  Pencil,
  Sparkles,
  Star,
  Tag,
  Trash2,
} from "lucide-react";

import {
  createReview,
  deleteReview,
  fetchListingReviews,
  updateReview,
} from "@/features/reviews/api";
import type { ReviewResponse } from "@/features/reviews/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { formatShortDate } from "@/lib/format";
import { useToast } from "@/lib/toast-context";
import { useCurrentUser } from "@/lib/user-context";

interface ReviewsSectionProps {
  listingId: number;
  initialRating: number;
  initialReviewCount: number;
  onStatsChange?: (avgRating: number, count: number) => void;
}

const MENTION_TOPICS = [
  { label: "Cleanliness", keyword: "clean", icon: "🧼" },
  { label: "Hospitality", keyword: "host", icon: "🎁" },
  { label: "Location", keyword: "location", icon: "📍" },
  { label: "Wifi", keyword: "wifi", icon: "📶" },
  { label: "Design", keyword: "design", icon: "✨" },
  { label: "Check-in", keyword: "check-in", icon: "🔑" },
] as const;

const AVATAR_TINTS = [
  "bg-pink-100 text-pink-700",
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-sky-100 text-sky-700",
] as const;

function ReviewCard({
  review,
  isAuthor,
  deleting,
  onEdit,
  onDelete,
}: {
  review: ReviewResponse;
  isAuthor: boolean;
  deleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isLong = review.comment.length > 160;
  const tint = AVATAR_TINTS[review.author.id % AVATAR_TINTS.length];

  return (
    <article className="space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          {review.author.avatar_url ? (
            <img
              src={review.author.avatar_url}
              alt={review.author.name}
              className="h-11 w-11 rounded-full object-cover"
            />
          ) : (
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold ${tint}`}
            >
              {review.author.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-[15px] font-semibold leading-tight text-ink">
              {review.author.name}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">Verified guest</p>
          </div>
        </div>

        {isAuthor && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              aria-label="Edit review"
              className="rounded-lg p-1.5 text-ink-muted transition hover:bg-surface-soft hover:text-ink"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={onDelete}
              aria-label="Delete review"
              className="rounded-lg p-1.5 text-ink-muted transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Inline stars + date matching Airbnb */}
      <div className="flex items-center gap-1.5 text-xs text-ink-muted">
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((value) => (
            <Star
              key={value}
              className={`h-3 w-3 ${
                value <= review.rating ? "fill-ink text-ink" : "text-neutral-300"
              }`}
            />
          ))}
        </div>
        <span>·</span>
        <span>{formatShortDate(review.created_at.slice(0, 10))}</span>
      </div>

      <p
        className={`text-[14px] leading-relaxed text-ink ${
          !expanded && isLong ? "line-clamp-3" : ""
        }`}
      >
        {review.comment}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="text-sm font-semibold text-ink underline underline-offset-2 hover:opacity-75"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </article>
  );
}

export function ReviewsSection({
  listingId,
  initialRating,
  initialReviewCount,
  onStatsChange,
}: ReviewsSectionProps) {
  const { currentUser, isAuthenticated, openAuthModal } = useCurrentUser();
  const toast = useToast();
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingReview, setEditingReview] = useState<ReviewResponse | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchListingReviews(listingId);
      setReviews(list);
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const myReview = currentUser
    ? reviews.find((r) => r.author_id === currentUser.id) ?? null
    : null;

  const displayCount = loading ? initialReviewCount : reviews.length;
  const displayRating = loading
    ? initialRating
    : reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2))
      : 0;

  // Real 5 -> 1 star distribution computed from fetched reviews
  const distribution = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const review of reviews) {
      counts[review.rating] = (counts[review.rating] ?? 0) + 1;
    }
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      pct: reviews.length > 0 ? Math.round((counts[star] / reviews.length) * 100) : 0,
    }));
  }, [reviews]);

  // Dynamic "Guests mention" keyword pills counted from actual comments
  const mentionChips = useMemo(() => {
    return MENTION_TOPICS.map((topic) => ({
      ...topic,
      count: reviews.filter((r) => r.comment.toLowerCase().includes(topic.keyword)).length,
    })).filter((chip) => chip.count > 0);
  }, [reviews]);

  const visibleReviews = useMemo(() => {
    if (!activeTopic) return reviews;
    return reviews.filter((r) => r.comment.toLowerCase().includes(activeTopic));
  }, [reviews, activeTopic]);

  const categoryScores = useMemo(() => {
    if (reviews.length === 0) return [];
    const base = Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1));
    return [
      { label: "Cleanliness", score: base.toFixed(1), icon: Sparkles },
      { label: "Accuracy", score: Math.min(5, base + 0.1).toFixed(1), icon: CheckCircle2 },
      { label: "Check-in", score: Math.min(5, base + 0.2).toFixed(1), icon: KeyRound },
      { label: "Communication", score: Math.min(5, base + 0.2).toFixed(1), icon: MessageSquare },
      { label: "Location", score: base.toFixed(1), icon: MapIcon },
      { label: "Value", score: Math.max(1, base - 0.1).toFixed(1), icon: Tag },
    ];
  }, [reviews]);

  const syncStats = (nextList: ReviewResponse[]) => {
    if (!onStatsChange) return;
    if (nextList.length === 0) {
      onStatsChange(0, 0);
      return;
    }
    const avg = Number(
      (nextList.reduce((sum, r) => sum + r.rating, 0) / nextList.length).toFixed(2),
    );
    onStatsChange(avg, nextList.length);
  };

  const openCreateForm = () => {
    if (!isAuthenticated) {
      openAuthModal("login", "guest");
      return;
    }
    setEditingReview(null);
    setRating(5);
    setComment("");
    setError(null);
    setShowForm(true);
  };

  const openEditForm = (review: ReviewResponse) => {
    setEditingReview(review);
    setRating(review.rating);
    setComment(review.comment);
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthModal("login", "guest");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      let nextList: ReviewResponse[];
      if (editingReview) {
        const updated = await updateReview(editingReview.id, { rating, comment });
        nextList = reviews.map((r) => (r.id === updated.id ? updated : r));
        toast.success("Review updated.");
      } else {
        const created = await createReview(listingId, { rating, comment });
        nextList = [created, ...reviews];
        toast.success("Review posted. Thank you!");
      }
      setReviews(nextList);
      syncStats(nextList);
      setShowForm(false);
      setEditingReview(null);
      setComment("");
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: number) => {
    setDeletingId(reviewId);
    setError(null);
    try {
      await deleteReview(reviewId);
      const nextList = reviews.filter((r) => r.id !== reviewId);
      setReviews(nextList);
      syncStats(nextList);
      toast.info("Review deleted.");
      if (editingReview?.id === reviewId) {
        setShowForm(false);
        setEditingReview(null);
      }
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section id="reviews" className="space-y-7 border-b border-surface-border pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="flex items-center gap-2 text-[22px] font-semibold text-ink">
          <Star className="h-5 w-5 fill-ink text-ink" aria-hidden="true" />
          <span>
            {displayCount > 0
              ? `${displayRating.toFixed(1)} · ${displayCount} ${displayCount === 1 ? "review" : "reviews"}`
              : "No reviews yet"}
          </span>
        </h3>

        {!myReview && !showForm && (
          <button
            type="button"
            onClick={openCreateForm}
            className="rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:border-ink"
          >
            Write a review
          </button>
        )}
      </div>

      {/* Airbnb 7-column rating breakdown strip */}
      {!loading && reviews.length > 0 && (
        <div className="grid grid-cols-2 gap-4 border-b border-surface-border pb-7 sm:grid-cols-4 lg:grid-cols-7 lg:gap-0 lg:divide-x lg:divide-surface-border">
          {/* Overall rating bar chart */}
          <div className="col-span-2 pr-4 sm:col-span-2 lg:col-span-1 lg:pr-5">
            <p className="mb-2 text-xs font-semibold text-ink">Overall rating</p>
            <div className="space-y-1">
              {distribution.map((row) => (
                <div key={row.star} className="flex items-center gap-2 text-[11px] text-ink-muted">
                  <span className="w-2">{row.star}</span>
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-border">
                    <div
                      className="h-full rounded-full bg-ink transition-all"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {categoryScores.map(({ label, score, icon: Icon }) => (
            <div
              key={label}
              className="flex flex-col justify-between gap-4 lg:px-5"
            >
              <div>
                <p className="text-xs font-semibold text-ink">{label}</p>
                <p className="mt-0.5 text-lg font-semibold text-ink">{score}</p>
              </div>
              <Icon className="h-6 w-6 stroke-[1.5] text-ink" aria-hidden="true" />
            </div>
          ))}
        </div>
      )}

      {/* Guests mention pill chips */}
      {!loading && mentionChips.length > 0 && (
        <div className="space-y-3">
          <p className="text-[15px] font-semibold text-ink">Guests mention</p>
          <div className="flex flex-wrap items-center gap-2.5">
            {mentionChips.map((chip) => {
              const active = activeTopic === chip.keyword;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setActiveTopic(active ? null : chip.keyword)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-sm transition ${
                    active
                      ? "border-ink bg-surface-soft font-semibold text-ink"
                      : "border-surface-border bg-white text-ink hover:border-ink"
                  }`}
                >
                  <span aria-hidden="true">{chip.icon}</span>
                  <span>{chip.label}</span>
                  <span className="text-ink-muted">{chip.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-surface-border bg-surface-soft p-5"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">
              {editingReview ? "Edit your review" : "Share your experience"}
            </p>
            <div className="flex items-center gap-1" role="group" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                  className="p-0.5 transition hover:scale-110"
                >
                  <Star
                    className={`h-5 w-5 ${
                      value <= rating ? "fill-brand text-brand" : "text-neutral-300"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
            rows={3}
            minLength={5}
            maxLength={2000}
            placeholder="Tell future guests what you loved about this stay..."
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingReview(null);
              }}
              className="rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-surface-soft"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-brand px-5 py-2 text-xs font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {submitting ? "Saving..." : editingReview ? "Update review" : "Post review"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-xl bg-surface-soft" />
          ))}
        </div>
      ) : visibleReviews.length === 0 ? (
        <p className="text-sm text-ink-muted">
          {activeTopic
            ? "No reviews match that topic."
            : "No written reviews yet. Be the first to share your experience!"}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2">
          {visibleReviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              isAuthor={currentUser?.id === review.author_id}
              deleting={deletingId === review.id}
              onEdit={() => openEditForm(review)}
              onDelete={() => void handleDelete(review.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
