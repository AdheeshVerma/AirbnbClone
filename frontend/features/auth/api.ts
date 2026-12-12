import { apiRequest } from "@/lib/api-client";
import {
  loginInputSchema,
  loginResponseSchema,
  logoutResponseSchema,
  type LoginInput,
  type LoginResponse,
  type LogoutResponse,
} from "@/features/auth/schemas";

export async function loginWithPassword(input: LoginInput): Promise<LoginResponse> {
  return apiRequest({
    path: "/api/auth/login",
    method: "POST",
    body: input,
    inputSchema: loginInputSchema,
    outputSchema: loginResponseSchema,
  });
}

export async function logoutSession(): Promise<LogoutResponse> {
  return apiRequest({
    path: "/api/auth/logout",
    method: "POST",
    outputSchema: logoutResponseSchema,
  });
}
