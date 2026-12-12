import { z } from "zod";

import { userPublicSchema } from "@/features/users/schemas";

export const reviewInputSchema = z.object({
  rating: z.number().int().min(1, "Please select a rating.").max(5),
  comment: z
    .string()
    .trim()
    .min(5, "Review must be at least 5 characters.")
    .max(2000, "Review cannot exceed 2000 characters."),
});

export const reviewResponseSchema = z.object({
  id: z.number().int().positive(),
  listing_id: z.number().int().positive(),
  author_id: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  comment: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  author: userPublicSchema,
});

export type ReviewInput = z.infer<typeof reviewInputSchema>;
export type ReviewResponse = z.infer<typeof reviewResponseSchema>;
