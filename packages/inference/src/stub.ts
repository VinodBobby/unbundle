import type { AnalysisResult } from "@unbundle/domain";
import { DISCLAIMER_TEXT } from "@unbundle/domain";

const LIKELY_STATES = [
  "alert",
  "play",
  "attention-seeking",
  "frustration",
  "distress",
  "discomfort",
  "uncertain",
] as const;

const VOCALIZATION_TYPES = ["bark", "whine", "growl", "howl", "yelp", "pant", "other"] as const;
const AROUSAL_LEVELS = ["low", "medium", "high"] as const;
const VALENCES = ["positive", "neutral", "negative"] as const;

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function rand(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function uuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function createMockAnalysisResult(sessionId: string): AnalysisResult {
  const primaryState = pick(LIKELY_STATES);
  const primaryConfidence = rand(0.45, 0.95);

  return {
    id: uuid(),
    sessionId,
    modelVersion: "stub-v0",
    createdAt: new Date().toISOString(),

    vocalizations: [
      {
        type: pick(VOCALIZATION_TYPES),
        confidence: rand(0.6, 0.95),
        startOffsetMs: 0,
        endOffsetMs: Math.floor(rand(500, 3000)),
      },
      {
        type: pick(VOCALIZATION_TYPES),
        confidence: rand(0.3, 0.8),
        startOffsetMs: Math.floor(rand(3000, 5000)),
        endOffsetMs: Math.floor(rand(5500, 8000)),
      },
    ],

    bodyLanguageCues: [
      { cue: "tail wagging rapidly", confidence: rand(0.5, 0.9) },
      { cue: "ears forward", confidence: rand(0.4, 0.85) },
    ],

    primaryEstimate: {
      likelyState: primaryState,
      confidence: primaryConfidence,
      arousal: pick(AROUSAL_LEVELS),
      valence: pick(VALENCES),
    },

    alternativeEstimates: [
      {
        likelyState: pick(LIKELY_STATES.filter((s) => s !== primaryState)),
        confidence: rand(0.1, primaryConfidence * 0.7),
        arousal: pick(AROUSAL_LEVELS),
        valence: pick(VALENCES),
      },
    ],

    overallConfidence: primaryConfidence,
    insufficientSignalFlags: [],

    evidence: [
      `Detected ${pick(VOCALIZATION_TYPES)} vocalization with ${pick(AROUSAL_LEVELS)} arousal`,
      "Body posture suggests " + pick(VALENCES) + " valence",
    ],

    suggestedNextStep: primaryState === "distress"
      ? "Consider consulting a veterinarian or certified animal behaviorist"
      : "Continue observing — capture another session for more data",

    disclaimer: DISCLAIMER_TEXT,
  };
}
