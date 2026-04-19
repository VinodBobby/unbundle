export const VocalizationType = {
  Bark: "bark",
  Whine: "whine",
  Growl: "growl",
  Howl: "howl",
  Yelp: "yelp",
  Pant: "pant",
  Other: "other",
} as const;
export type VocalizationType = (typeof VocalizationType)[keyof typeof VocalizationType];

export const ArousalLevel = {
  Low: "low",
  Medium: "medium",
  High: "high",
} as const;
export type ArousalLevel = (typeof ArousalLevel)[keyof typeof ArousalLevel];

export const Valence = {
  Positive: "positive",
  Neutral: "neutral",
  Negative: "negative",
} as const;
export type Valence = (typeof Valence)[keyof typeof Valence];

export const LikelyState = {
  Alert: "alert",
  Play: "play",
  AttentionSeeking: "attention-seeking",
  Frustration: "frustration",
  Distress: "distress",
  Discomfort: "discomfort",
  Uncertain: "uncertain",
} as const;
export type LikelyState = (typeof LikelyState)[keyof typeof LikelyState];

export const InsufficientSignalFlag = {
  AudioTooQuiet: "audio-too-quiet",
  AudioTooNoisy: "audio-too-noisy",
  NoDogDetected: "no-dog-detected",
  MultipleDogs: "multiple-dogs-detected",
  SessionTooShort: "session-too-short",
  LowConfidence: "low-overall-confidence",
} as const;
export type InsufficientSignalFlag =
  (typeof InsufficientSignalFlag)[keyof typeof InsufficientSignalFlag];

export const VOCALIZATION_TYPES = Object.values(VocalizationType);
export const AROUSAL_LEVELS = Object.values(ArousalLevel);
export const VALENCES = Object.values(Valence);
export const LIKELY_STATES = Object.values(LikelyState);
export const INSUFFICIENT_SIGNAL_FLAGS = Object.values(InsufficientSignalFlag);
