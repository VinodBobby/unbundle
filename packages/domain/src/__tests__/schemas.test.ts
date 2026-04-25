import { describe, expect, it } from "vitest";
import {
  DogProfileSchema,
  CreateDogProfileSchema,
  SessionSchema,
  CreateSessionSchema,
  AnalysisResultSchema,
  FeedbackSchema,
  DISCLAIMER_TEXT,
} from "../schemas/index.js";

const uuid = "550e8400-e29b-41d4-a716-446655440000";
const now = new Date().toISOString();

describe("DogProfileSchema", () => {
  const valid = {
    id: uuid,
    ownerId: uuid,
    name: "Rex",
    breed: "Labrador",
    approximateAgeMonths: 36,
    weightKg: 30,
    knownConditions: [],
    createdAt: now,
    updatedAt: now,
  };

  it("parses a valid profile", () => {
    expect(DogProfileSchema.parse(valid)).toMatchObject({ name: "Rex" });
  });

  it("rejects empty name", () => {
    expect(() => DogProfileSchema.parse({ ...valid, name: "" })).toThrow();
  });

  it("rejects missing id", () => {
    const noId: Partial<typeof valid> = { ...valid };
    delete noId.id;
    expect(() => DogProfileSchema.parse(noId)).toThrow();
  });

  it("allows optional fields to be missing", () => {
    const minimal = { id: uuid, ownerId: uuid, name: "Fido", createdAt: now, updatedAt: now };
    expect(DogProfileSchema.parse(minimal)).toMatchObject({ name: "Fido" });
  });
});

describe("CreateDogProfileSchema", () => {
  it("parses with just a name", () => {
    expect(CreateDogProfileSchema.parse({ name: "Rex" })).toMatchObject({ name: "Rex" });
  });

  it("rejects if name is too long", () => {
    expect(() => CreateDogProfileSchema.parse({ name: "a".repeat(101) })).toThrow();
  });
});

describe("SessionSchema", () => {
  const valid = {
    id: uuid,
    userId: uuid,
    dogProfileId: uuid,
    status: "active",
    captureMode: "audio-only",
    startedAt: now,
    endedAt: null,
    durationMs: null,
    clipStorageKey: null,
    deviceInfo: { platform: "ios", osVersion: "17.0", deviceModel: "iPhone 15" },
    createdAt: now,
  };

  it("parses a valid session", () => {
    expect(SessionSchema.parse(valid)).toMatchObject({ status: "active" });
  });

  it("rejects invalid status", () => {
    expect(() => SessionSchema.parse({ ...valid, status: "bogus" })).toThrow();
  });

  it("rejects invalid capture mode", () => {
    expect(() => SessionSchema.parse({ ...valid, captureMode: "video-only" })).toThrow();
  });

  it("rejects invalid platform", () => {
    expect(() =>
      SessionSchema.parse({
        ...valid,
        deviceInfo: { ...valid.deviceInfo, platform: "windows" },
      }),
    ).toThrow();
  });
});

describe("CreateSessionSchema", () => {
  it("parses valid create input", () => {
    const input = {
      dogProfileId: uuid,
      captureMode: "audio-video",
      deviceInfo: { platform: "android", osVersion: "14", deviceModel: "Pixel 8" },
    };
    expect(CreateSessionSchema.parse(input)).toMatchObject({ captureMode: "audio-video" });
  });
});

describe("AnalysisResultSchema", () => {
  const valid = {
    id: uuid,
    sessionId: uuid,
    modelVersion: "stub-v0",
    createdAt: now,
    vocalizations: [
      { type: "bark", confidence: 0.85, startOffsetMs: 0, endOffsetMs: 2000 },
    ],
    bodyLanguageCues: [
      { cue: "tail wagging", confidence: 0.7 },
    ],
    primaryEstimate: {
      likelyState: "play",
      confidence: 0.82,
      arousal: "high",
      valence: "positive",
    },
    alternativeEstimates: [
      { likelyState: "alert", confidence: 0.3, arousal: "medium", valence: "neutral" },
    ],
    overallConfidence: 0.82,
    insufficientSignalFlags: [],
    evidence: ["Detected bark with high arousal"],
    suggestedNextStep: "Continue observing",
    disclaimer: DISCLAIMER_TEXT,
  };

  it("parses a valid analysis result", () => {
    expect(AnalysisResultSchema.parse(valid)).toMatchObject({ modelVersion: "stub-v0" });
  });

  it("rejects wrong disclaimer text", () => {
    expect(() =>
      AnalysisResultSchema.parse({ ...valid, disclaimer: "wrong text" }),
    ).toThrow();
  });

  it("rejects confidence > 1", () => {
    expect(() =>
      AnalysisResultSchema.parse({ ...valid, overallConfidence: 1.5 }),
    ).toThrow();
  });

  it("rejects confidence < 0", () => {
    expect(() =>
      AnalysisResultSchema.parse({
        ...valid,
        primaryEstimate: { ...valid.primaryEstimate, confidence: -0.1 },
      }),
    ).toThrow();
  });

  it("rejects empty evidence array", () => {
    expect(() =>
      AnalysisResultSchema.parse({ ...valid, evidence: [] }),
    ).toThrow();
  });

  it("rejects invalid likely state", () => {
    expect(() =>
      AnalysisResultSchema.parse({
        ...valid,
        primaryEstimate: { ...valid.primaryEstimate, likelyState: "happy" },
      }),
    ).toThrow();
  });

  it("rejects more than 3 alternative estimates", () => {
    const tooMany = Array(4).fill(valid.alternativeEstimates[0]);
    expect(() =>
      AnalysisResultSchema.parse({ ...valid, alternativeEstimates: tooMany }),
    ).toThrow();
  });
});

describe("FeedbackSchema", () => {
  it("parses valid feedback", () => {
    expect(FeedbackSchema.parse({ sessionId: uuid, accurate: true })).toMatchObject({
      accurate: true,
    });
  });

  it("accepts optional notes", () => {
    expect(
      FeedbackSchema.parse({ sessionId: uuid, accurate: false, notes: "Seemed wrong" }),
    ).toMatchObject({ notes: "Seemed wrong" });
  });

  it("rejects notes that are too long", () => {
    expect(() =>
      FeedbackSchema.parse({ sessionId: uuid, accurate: true, notes: "x".repeat(2001) }),
    ).toThrow();
  });
});
