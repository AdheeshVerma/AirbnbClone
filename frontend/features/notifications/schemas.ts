import { z } from "zod";

export const notificationSchema = z.object({
  id: z.number().int().positive(),
  user_id: z.number().int().positive(),
  kind: z.string(),
  title: z.string(),
  message: z.string(),
  link_url: z.string().nullable().optional(),
  is_read: z.boolean(),
  created_at: z.string(),
});

export const unreadCountSchema = z.object({
  unread_count: z.number().int().nonnegative(),
});

export type NotificationItem = z.infer<typeof notificationSchema>;
export type UnreadCountResponse = z.infer<typeof unreadCountSchema>;
