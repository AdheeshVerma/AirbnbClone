import { z } from "zod";

export const userRoleSchema = z.enum(["guest", "host"]);

export const userPublicSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  email: z.string().email(),
  role: userRoleSchema,
  avatar_url: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  is_superhost: z.boolean(),
});

export const userResponseSchema = userPublicSchema.extend({
  created_at: z.string(),
});

export const healthResponseSchema = z.object({
  status: z.string(),
  environment: z.string(),
  database: z.string(),
});

export type UserPublic = z.infer<typeof userPublicSchema>;
export type UserResponse = z.infer<typeof userResponseSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
