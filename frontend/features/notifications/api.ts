import { z } from "zod";

import {
  notificationSchema,
  unreadCountSchema,
  type NotificationItem,
  type UnreadCountResponse,
} from "@/features/notifications/schemas";
import { apiRequest } from "@/lib/api-client";

export async function fetchNotifications(): Promise<NotificationItem[]> {
  return apiRequest({
    path: "/api/notifications",
    outputSchema: z.array(notificationSchema),
  });
}

export async function fetchUnreadNotificationCount(): Promise<UnreadCountResponse> {
  return apiRequest({
    path: "/api/notifications/unread-count",
    outputSchema: unreadCountSchema,
  });
}

export async function markNotificationAsRead(notificationId: number): Promise<NotificationItem> {
  return apiRequest({
    path: `/api/notifications/${notificationId}/read`,
    method: "POST",
    outputSchema: notificationSchema,
  });
}

export async function markAllNotificationsAsRead(): Promise<UnreadCountResponse> {
  return apiRequest({
    path: "/api/notifications/read-all",
    method: "POST",
    outputSchema: unreadCountSchema,
  });
}
