import { z } from "zod";

export const wishlistItemResponseSchema = z.object({
  id: z.number().int().positive(),
  user_id: z.number().int().positive(),
  listing_id: z.number().int().positive(),
  created_at: z.string(),
});

export const wishlistIdsSchema = z.array(z.number().int().positive());

export type WishlistItemResponse = z.infer<typeof wishlistItemResponseSchema>;
