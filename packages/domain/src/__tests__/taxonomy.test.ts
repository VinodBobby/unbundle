import { describe, expect, it } from "vitest";
import {
  VocalizationType,
  ArousalLevel,
  Valence,
  LikelyState,
  InsufficientSignalFlag,
  VOCALIZATION_TYPES,
  AROUSAL_LEVELS,
  VALENCES,
  LIKELY_STATES,
  INSUFFICIENT_SIGNAL_FLAGS,
} from "../taxonomy.js";

describe("taxonomy constants", () => {
  it("has 7 vocalization types", () => {
    expect(VOCALIZATION_TYPES).toHaveLength(7);
    expect(VOCALIZATION_TYPES).toContain("bark");
    expect(VOCALIZATION_TYPES).toContain("other");
  });

  it("has 3 arousal levels", () => {
    expect(AROUSAL_LEVELS).toEqual(["low", "medium", "high"]);
  });

  it("has 3 valences", () => {
    expect(VALENCES).toEqual(["positive", "neutral", "negative"]);
  });

  it("has 7 likely states", () => {
    expect(LIKELY_STATES).toHaveLength(7);
    expect(LIKELY_STATES).toContain("alert");
    expect(LIKELY_STATES).toContain("uncertain");
    expect(LIKELY_STATES).toContain("attention-seeking");
  });

  it("has 6 insufficient signal flags", () => {
    expect(INSUFFICIENT_SIGNAL_FLAGS).toHaveLength(6);
    expect(INSUFFICIENT_SIGNAL_FLAGS).toContain("audio-too-quiet");
  });

  it("const objects match array values", () => {
    expect(Object.values(VocalizationType)).toEqual(VOCALIZATION_TYPES);
    expect(Object.values(ArousalLevel)).toEqual(AROUSAL_LEVELS);
    expect(Object.values(Valence)).toEqual(VALENCES);
    expect(Object.values(LikelyState)).toEqual(LIKELY_STATES);
    expect(Object.values(InsufficientSignalFlag)).toEqual(INSUFFICIENT_SIGNAL_FLAGS);
  });
});
