import { z } from "zod";

import { userResponseSchema, userRoleSchema } from "@/features/users/schemas";

export const loginInputSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  expected_role: userRoleSchema.optional(),
});

export const loginResponseSchema = z.object({
  user: userResponseSchema,
  message: z.string(),
});

export const logoutResponseSchema = z.object({
  message: z.string(),
});

export type LoginInput = z.infer<typeof loginInputSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type LogoutResponse = z.infer<typeof logoutResponseSchema>;
