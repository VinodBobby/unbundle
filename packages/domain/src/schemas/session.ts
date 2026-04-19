import { z } from "zod";

export const SessionStatus = {
  Active: "active",
  Processing: "processing",
  Complete: "complete",
  Failed: "failed",
  Cancelled: "cancelled",
} as const;
export type SessionStatus = (typeof SessionStatus)[keyof typeof SessionStatus];

export const CaptureMode = {
  AudioOnly: "audio-only",
  AudioVideo: "audio-video",
} as const;
export type CaptureMode = (typeof CaptureMode)[keyof typeof CaptureMode];

export const DeviceInfoSchema = z.object({
  platform: z.enum(["ios", "android"]),
  osVersion: z.string(),
  deviceModel: z.string(),
});

export type DeviceInfo = z.infer<typeof DeviceInfoSchema>;

export const SessionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  dogProfileId: z.string().uuid(),
  status: z.enum([
    SessionStatus.Active,
    SessionStatus.Processing,
    SessionStatus.Complete,
    SessionStatus.Failed,
    SessionStatus.Cancelled,
  ]),
  captureMode: z.enum([CaptureMode.AudioOnly, CaptureMode.AudioVideo]),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().nullable(),
  durationMs: z.number().int().nonnegative().nullable(),
  clipStorageKey: z.string().nullable(),
  deviceInfo: DeviceInfoSchema,
  createdAt: z.string().datetime(),
});

export type Session = z.infer<typeof SessionSchema>;

export const CreateSessionSchema = z.object({
  dogProfileId: z.string().uuid(),
  captureMode: z.enum([CaptureMode.AudioOnly, CaptureMode.AudioVideo]),
  deviceInfo: DeviceInfoSchema,
});

export type CreateSession = z.infer<typeof CreateSessionSchema>;
