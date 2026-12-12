"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import {
  addListingToWishlist,
  fetchWishlistIds,
  removeListingFromWishlist,
} from "@/features/wishlists/api";
import { useToast } from "@/lib/toast-context";
import { useCurrentUser } from "@/lib/user-context";

interface WishlistContextValue {
  savedIds: Set<number>;
  isSaved: (listingId: number) => boolean;
  toggleWishlist: (listingId: number) => Promise<void>;
  refreshWishlistIds: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { currentUser, isAuthenticated, isLoading, openAuthModal } = useCurrentUser();
  const toast = useToast();
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());

  const refreshWishlistIds = useCallback(async () => {
    if (!isAuthenticated) {
      setSavedIds(new Set());
      return;
    }
    try {
      const ids = await fetchWishlistIds();
      setSavedIds(new Set(ids));
    } catch {
      // Leave existing state unchanged if backend is temporarily unreachable.
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isLoading) {
      void refreshWishlistIds();
    }
  }, [isLoading, currentUser?.id, refreshWishlistIds]);

  const isSaved = useCallback((listingId: number) => savedIds.has(listingId), [savedIds]);

  const toggleWishlist = useCallback(
    async (listingId: number) => {
      if (!isAuthenticated) {
        openAuthModal("login", "guest");
        return;
      }

      const wasSaved = savedIds.has(listingId);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(listingId);
        else next.add(listingId);
        return next;
      });

      try {
        if (wasSaved) {
          await removeListingFromWishlist(listingId);
          toast.info("Removed from wishlists.");
        } else {
          await addListingToWishlist(listingId);
          toast.success("Saved to wishlists.");
        }
      } catch {
        // Revert optimistic update on failure.
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
        toast.error("Could not update wishlist. Please try again.");
      }
    },
    [isAuthenticated, openAuthModal, savedIds, toast],
  );

  return (
    <WishlistContext.Provider value={{ savedIds, isSaved, toggleWishlist, refreshWishlistIds }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }
  return ctx;
}
