import { z } from "zod";

export const DISCLAIMER_TEXT =
  "This is a behavioral estimate, not a diagnosis. It is not veterinary advice. When in doubt, consult a veterinarian or certified animal behaviorist." as const;

export const VocalizationDetectionSchema = z.object({
  type: z.enum(["bark", "whine", "growl", "howl", "yelp", "pant", "other"]),
  confidence: z.number().min(0).max(1),
  startOffsetMs: z.number().int().nonnegative(),
  endOffsetMs: z.number().int().nonnegative(),
});

export type VocalizationDetection = z.infer<typeof VocalizationDetectionSchema>;

export const BodyLanguageCueSchema = z.object({
  cue: z.string(),
  confidence: z.number().min(0).max(1),
  frameTimestampMs: z.number().int().nonnegative().optional(),
});

export type BodyLanguageCue = z.infer<typeof BodyLanguageCueSchema>;

export const BehaviorEstimateSchema = z.object({
  likelyState: z.enum([
    "alert",
    "play",
    "attention-seeking",
    "frustration",
    "distress",
    "discomfort",
    "uncertain",
  ]),
  confidence: z.number().min(0).max(1),
  arousal: z.enum(["low", "medium", "high"]),
  valence: z.enum(["positive", "neutral", "negative"]),
});

export type BehaviorEstimate = z.infer<typeof BehaviorEstimateSchema>;

export const AnalysisResultSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  modelVersion: z.string(),
  createdAt: z.string().datetime(),

  vocalizations: z.array(VocalizationDetectionSchema),
  bodyLanguageCues: z.array(BodyLanguageCueSchema),

  primaryEstimate: BehaviorEstimateSchema,
  alternativeEstimates: z.array(BehaviorEstimateSchema).max(3),

  overallConfidence: z.number().min(0).max(1),
  insufficientSignalFlags: z.array(
    z.enum([
      "audio-too-quiet",
      "audio-too-noisy",
      "no-dog-detected",
      "multiple-dogs-detected",
      "session-too-short",
      "low-overall-confidence",
    ]),
  ),

  evidence: z.array(z.string()).min(1),
  suggestedNextStep: z.string().nullable(),

  disclaimer: z.literal(DISCLAIMER_TEXT),
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

export const FeedbackSchema = z.object({
  sessionId: z.string().uuid(),
  accurate: z.boolean(),
  notes: z.string().max(2000).optional(),
});

export type Feedback = z.infer<typeof FeedbackSchema>;
