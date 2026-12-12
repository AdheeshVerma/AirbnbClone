"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Star, Trash2 } from "lucide-react";

import {
  createReview,
  deleteReview,
  fetchListingReviews,
  updateReview,
} from "@/features/reviews/api";
import type { ReviewResponse } from "@/features/reviews/schemas";
import { getUserFacingErrorMessage } from "@/lib/api-error";
import { formatShortDate } from "@/lib/format";
import { useCurrentUser } from "@/lib/user-context";

interface ReviewsSectionProps {
  listingId: number;
  initialRating: number;
  initialReviewCount: number;
  onStatsChange?: (avgRating: number, count: number) => void;
}

export function ReviewsSection({
  listingId,
  initialRating,
  initialReviewCount,
  onStatsChange,
}: ReviewsSectionProps) {
  const { currentUser, isAuthenticated, openAuthModal } = useCurrentUser();
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      } else {
        const created = await createReview(listingId, { rating, comment });
        nextList = [created, ...reviews];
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
    <section id="reviews" className="space-y-5 border-b border-surface-border pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="flex items-center gap-2 text-[22px] font-semibold text-ink">
          <Star className="h-5 w-5 fill-ink text-ink" aria-hidden="true" />
          <span>
            {displayCount > 0
              ? `${displayRating.toFixed(2)} · ${displayCount} ${displayCount === 1 ? "review" : "reviews"}`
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-xl bg-surface-soft" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-ink-muted">
          No written reviews yet. Be the first to share your experience!
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {reviews.map((review) => {
            const isAuthor = currentUser?.id === review.author_id;
            return (
              <article key={review.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    {review.author.avatar_url ? (
                      <img
                        src={review.author.avatar_url}
                        alt={review.author.name}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                        {review.author.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-ink">{review.author.name}</p>
                      <p className="text-xs text-ink-muted">
                        {formatShortDate(review.created_at.slice(0, 10))}
                      </p>
                    </div>
                  </div>

                  {isAuthor && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditForm(review)}
                        aria-label="Edit review"
                        className="rounded-lg p-1.5 text-ink-muted transition hover:bg-surface-soft hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === review.id}
                        onClick={() => void handleDelete(review.id)}
                        aria-label="Delete review"
                        className="rounded-lg p-1.5 text-ink-muted transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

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

                <p className="text-sm leading-relaxed text-ink">{review.comment}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
