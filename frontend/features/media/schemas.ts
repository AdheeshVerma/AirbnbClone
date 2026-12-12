import { z } from "zod";

export const uploadImageResponseSchema = z.object({
  object_key: z.string(),
  storage_ref: z.string(),
  url: z.string().url(),
  expires_in: z.number().int().positive(),
});

export const presignGetResponseSchema = z.object({
  object_key: z.string(),
  url: z.string().url(),
  expires_in: z.number().int().positive(),
});

export type UploadImageResponse = z.infer<typeof uploadImageResponseSchema>;
export type PresignGetResponse = z.infer<typeof presignGetResponseSchema>;
