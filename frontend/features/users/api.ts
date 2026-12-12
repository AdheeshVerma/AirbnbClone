import { z } from "zod";

import { apiRequest } from "@/lib/api-client";
import {
  healthResponseSchema,
  userResponseSchema,
  type HealthResponse,
  type UserResponse,
} from "@/features/users/schemas";

export async function fetchHealth(): Promise<HealthResponse> {
  return apiRequest({
    path: "/api/health",
    outputSchema: healthResponseSchema,
  });
}

export async function fetchDemoUsers(): Promise<UserResponse[]> {
  return apiRequest({
    path: "/api/users",
    outputSchema: z.array(userResponseSchema),
  });
}

export async function fetchCurrentUser(): Promise<UserResponse> {
  return apiRequest({
    path: "/api/users/me",
    outputSchema: userResponseSchema,
  });
}
