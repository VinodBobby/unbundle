import type {
  AnalysisResult,
  BehaviorEstimate,
  BodyLanguageCue,
  InsufficientSignalFlag,
  LikelyState,
} from "@unbundle/domain";
import { DISCLAIMER_TEXT, LIKELY_STATES } from "@unbundle/domain";
import {
  featuresFromPose,
  tailMotionFrom,
  type BodyPosture,
  type EarSet,
  type MouthState,
  type PostureFeatures,
  type TailCarriage,
  type TailMotion,
  type WeightShift,
} from "./geometry.js";
import type { DogPose } from "./skeleton.js";

export const POSTURE_MODEL_VERSION = "posture-geometry-v1";
export const UNCERTAIN_CONFIDENCE = 0.4;
/** Frames kept for tail motion. At 8 fps this is about one second. */
export const POSTURE_WINDOW = 8;

export type KeypointSource = "estimator" | "preview";

export interface PostureReading {
  modelVersion: string;
  keypointSource: KeypointSource;
  cues: BodyLanguageCue[];
  primaryEstimate: BehaviorEstimate;
  alternativeEstimates: BehaviorEstimate[];
  overallConfidence: number;
  insufficientSignalFlags: InsufficientSignalFlag[];
  evidence: string[];
  suggestedNextStep: string | null;
  features: PostureFeatures;
  tailMotion: TailMotion;
}

type ScoreMap = Record<LikelyState, number>;

export function interpretPoses(
  poses: readonly DogPose[],
  source: KeypointSource,
  keypointModel?: string,
): PostureReading {
  const latest = poses[poses.length - 1];
  const features = latest ? featuresFromPose(latest) : hiddenFeatures();
  const motion = tailMotionFrom(
    continuousTrack(poses.map((pose) => [pose, featuresFromPose(pose)])),
  );
  const scores = scorePosture(features, motion);
  const signal = features.dogVisible ? features.meanConfidence : 0;
  const motionFactor = motion === "unknown" ? 0.92 : 1;
  const ranked = LIKELY_STATES.map((state) => ({ state, score: scores[state] })).sort(
    (a, b) => b.score - a.score,
  );
  const top = ranked[0] ?? { state: "uncertain" as const, score: 0 };

  let confidence = clamp01(top.score * signal * motionFactor);
  let state: LikelyState = top.state;
  const flags: InsufficientSignalFlag[] = [];

  if (!features.dogVisible) flags.push("no-dog-detected");
  if ((latest?.instanceCount ?? 0) > 1) {
    flags.push("multiple-dogs-detected");
    state = "uncertain";
    confidence = Math.min(confidence, UNCERTAIN_CONFIDENCE - 0.01);
  }
  if (confidence < UNCERTAIN_CONFIDENCE || state === "uncertain") {
    state = "uncertain";
    confidence = Math.min(confidence, UNCERTAIN_CONFIDENCE - 0.01);
    if (!flags.includes("low-overall-confidence")) flags.push("low-overall-confidence");
  }

  const timestampMs = latest?.timestampMs;
  // With several dogs in frame the skeleton may not be the session's dog, so nothing is attributed.
  const severalDogs = (latest?.instanceCount ?? 0) > 1;
  const primary = hypothesis(state, confidence, features, motion);
  const alternatives = severalDogs
    ? []
    : alternativesFor(ranked, primary.likelyState, signal, motionFactor, features, motion);

  return {
    modelVersion: modelVersionFor(source, keypointModel),
    keypointSource: source,
    cues: severalDogs ? [] : cuesFor(features, motion, timestampMs),
    primaryEstimate: primary,
    alternativeEstimates: alternatives,
    overallConfidence: confidence,
    insufficientSignalFlags: flags,
    evidence: evidenceFor(features, motion, latest?.instanceCount ?? 0),
    suggestedNextStep: nextStep(state),
    features,
    tailMotion: motion,
  };
}

export function analysisFromPosture(sessionId: string, reading: PostureReading): AnalysisResult {
  return {
    id: createId(),
    sessionId,
    modelVersion: reading.modelVersion,
    createdAt: new Date().toISOString(),
    vocalizations: [],
    bodyLanguageCues: reading.cues,
    primaryEstimate: reading.primaryEstimate,
    alternativeEstimates: reading.alternativeEstimates,
    overallConfidence: reading.overallConfidence,
    insufficientSignalFlags: reading.insufficientSignalFlags,
    evidence: reading.evidence,
    suggestedNextStep: reading.suggestedNextStep,
    disclaimer: DISCLAIMER_TEXT,
  };
}

/**
 * Audio remains the primary estimate. A live pose estimator adds posture cues.
 * Preview skeletons are not mixed into a result about the dog in front of the camera.
 *
 * Only camera-scene flags carry over. A weak posture reading says nothing about
 * the overall confidence, which stays the audio result's.
 */
export function applyPostureEvidence(
  result: AnalysisResult,
  reading: PostureReading,
): AnalysisResult {
  if (reading.keypointSource !== "estimator") return result;

  const flags = [...result.insufficientSignalFlags];
  for (const flag of reading.insufficientSignalFlags) {
    if (flag === "low-overall-confidence") continue;
    if (!flags.includes(flag)) flags.push(flag);
  }

  const evidence = [...result.evidence];
  for (const line of reading.evidence) {
    if (!evidence.includes(line)) evidence.push(line);
  }

  return {
    ...result,
    modelVersion: `${result.modelVersion}+${reading.modelVersion}`,
    bodyLanguageCues: [...result.bodyLanguageCues, ...reading.cues],
    evidence: evidence.slice(0, 8),
    insufficientSignalFlags: flags,
  };
}

/**
 * Features since the dog was last lost or confused with another: after the
 * latest frame with no visible dog or several dogs. Skeletons before that may
 * belong to a different animal, so their tail positions must not count as this
 * dog's wag. Motion stays unknown until enough continuous frames arrive, which
 * means a single missed detection also restarts it.
 */
function continuousTrack(
  frames: readonly (readonly [DogPose, PostureFeatures])[],
): PostureFeatures[] {
  let start = 0;
  for (let i = frames.length - 1; i >= 0; i--) {
    const [pose, features] = frames[i]!;
    if (pose.instanceCount !== 1 || !features.dogVisible) {
      start = i + 1;
      break;
    }
  }
  return frames.slice(start).map(([, features]) => features);
}

function modelVersionFor(source: KeypointSource, keypointModel: string | undefined): string {
  if (source === "preview") return `${POSTURE_MODEL_VERSION}+preview-keypoints`;
  return keypointModel ? `${POSTURE_MODEL_VERSION}+${keypointModel}` : POSTURE_MODEL_VERSION;
}

function scorePosture(features: PostureFeatures, motion: TailMotion): ScoreMap {
  const scores: ScoreMap = {
    alert: 0,
    play: 0,
    "attention-seeking": 0,
    frustration: 0,
    distress: 0,
    discomfort: 0,
    uncertain: 0,
  };

  if (!features.dogVisible) {
    scores.uncertain = 1;
    return scores;
  }

  // The mouth only nudges a pattern the body already shows: panting also comes with heat and effort.
  const mouthOpen = features.mouth === "open" || features.mouth === "tongue-out";

  if (features.body === "play-bow") scores.play += mouthOpen ? 0.78 : 0.7;

  if (
    features.body === "standing" &&
    features.earSet === "forward" &&
    (motion === "slow" || motion === "rapid") &&
    (features.tailCarriage === "high" || features.tailCarriage === "level")
  ) {
    scores["attention-seeking"] += (motion === "rapid" ? 0.58 : 0.52) + (mouthOpen ? 0.05 : 0);
  }

  if (
    features.body === "standing" &&
    features.earSet === "forward" &&
    (motion === "still" || motion === "unknown") &&
    features.tailCarriage !== "tucked" &&
    features.tailCarriage !== "low" &&
    features.weight !== "forward"
  ) {
    scores.alert += features.mouth === "closed" ? 0.68 : 0.64;
  }

  if (
    features.body === "standing" &&
    features.earSet === "back" &&
    features.tailCarriage === "low" &&
    features.weight === "forward"
  ) {
    scores.frustration += 0.66;
  }

  if (
    features.tailCarriage === "tucked" &&
    (features.earSet === "flattened" || features.earSet === "back") &&
    (features.body === "crouched" || features.body === "lying")
  ) {
    scores.distress += 0.72;
  }

  if (
    features.body === "crouched" &&
    features.tailCarriage === "low" &&
    motion !== "rapid" &&
    features.earSet !== "forward" &&
    features.earSet !== "unknown"
  ) {
    scores.discomfort += 0.6;
  }

  if (features.body === "lying" && features.tailCarriage !== "tucked" && motion === "still") {
    scores.discomfort += 0.2;
    scores.uncertain += 0.35;
  }

  const peak = Math.max(...LIKELY_STATES.map((state) => scores[state]));
  if (peak < 0.45) scores.uncertain += 0.45;
  return scores;
}

function hypothesis(
  state: LikelyState,
  confidence: number,
  features: PostureFeatures,
  motion: TailMotion,
): BehaviorEstimate {
  if (state === "uncertain") {
    return {
      likelyState: "uncertain",
      confidence,
      arousal: "low",
      valence: "neutral",
    };
  }
  return {
    likelyState: state,
    confidence,
    arousal: arousalFor(state, motion, features),
    valence: valenceFor(state),
  };
}

function alternativesFor(
  ranked: readonly { state: LikelyState; score: number }[],
  primary: LikelyState,
  signal: number,
  motionFactor: number,
  features: PostureFeatures,
  motion: TailMotion,
): BehaviorEstimate[] {
  const alternatives: BehaviorEstimate[] = [];
  for (const row of ranked) {
    if (alternatives.length >= 2) break;
    if (row.state === "uncertain" || row.state === primary || row.score <= 0) continue;
    const raw = clamp01(row.score * signal * motionFactor);
    const confidence = primary === "uncertain" ? Math.min(raw, UNCERTAIN_CONFIDENCE - 0.01) : raw;
    if (confidence <= 0) continue;
    alternatives.push(hypothesis(row.state, confidence, features, motion));
  }
  return alternatives;
}

function cuesFor(
  features: PostureFeatures,
  motion: TailMotion,
  timestampMs: number | undefined,
): BodyLanguageCue[] {
  if (!features.dogVisible) return [];
  const confidence = round2(features.meanConfidence);
  const cues: BodyLanguageCue[] = [];
  const add = (cue: string) => {
    cues.push({
      cue,
      confidence,
      ...(timestampMs !== undefined ? { frameTimestampMs: timestampMs } : {}),
    });
  };

  const tail: Record<TailCarriage, string | null> = {
    high: "tail carried high",
    level: "tail level with the back",
    low: "tail carried low",
    tucked: "tail tucked",
    unknown: null,
  };
  const ears: Record<EarSet, string | null> = {
    forward: "ears forward",
    neutral: "ears neutral",
    back: "ears back",
    flattened: "ears flattened",
    unknown: null,
  };
  const body: Record<BodyPosture, string | null> = {
    standing: "standing posture",
    "play-bow": "play bow",
    crouched: "crouched posture",
    lying: "lying posture",
    unknown: null,
  };
  const weight: Record<WeightShift, string | null> = {
    forward: "weight shifted forward",
    centered: null,
    back: "head raised",
    unknown: null,
  };
  const mouth: Record<MouthState, string | null> = {
    closed: "mouth closed",
    open: "mouth open",
    "tongue-out": "tongue out",
    unknown: null,
  };

  const tailCue = tail[features.tailCarriage];
  const earCue = ears[features.earSet];
  const bodyCue = body[features.body];
  const weightCue = weight[features.weight];
  const mouthCue = mouth[features.mouth];
  if (tailCue) add(tailCue);
  if (motion === "rapid") add("tail moving rapidly");
  if (motion === "slow") add("tail moving slowly");
  if (earCue) add(earCue);
  if (bodyCue) add(bodyCue);
  if (weightCue) add(weightCue);
  if (mouthCue) add(mouthCue);
  return cues;
}

function evidenceFor(
  features: PostureFeatures,
  motion: TailMotion,
  instanceCount: number,
): string[] {
  if (instanceCount > 1) {
    return ["More than one dog may be in frame, so the posture estimate is uncertain"];
  }
  if (!features.dogVisible) {
    return ["No clear dog outline was found in the frame, so the posture estimate is uncertain"];
  }

  const lines: string[] = [];
  if (features.body === "play-bow") {
    lines.push(
      "The front of the body is lowered while the hips stay raised, which suggests a play bow",
    );
  }
  if (features.body === "crouched") {
    lines.push("The legs are bent and the body is lowered");
  }
  if (features.body === "lying") {
    lines.push("The body sits close to the ground, which leaves the posture ambiguous");
  }
  if (features.tailCarriage === "high") {
    lines.push("The tail line sits above the back, which may indicate higher arousal");
  }
  if (features.tailCarriage === "level") {
    lines.push("The tail line is roughly level with the back");
  }
  if (features.tailCarriage === "low") {
    lines.push("The tail line hangs below the back, which suggests a lowered posture");
  }
  if (features.tailCarriage === "tucked") {
    lines.push("The tail line is tucked toward the belly, which may indicate unease");
  }
  if (motion === "rapid") lines.push("The tail line is moving quickly across recent frames");
  if (motion === "slow") lines.push("The tail line is moving slowly across recent frames");
  if (features.earSet === "forward") lines.push("The ears sit forward of the skull");
  if (features.earSet === "back") lines.push("The ears are drawn back");
  if (features.earSet === "flattened") {
    lines.push("The ears appear flattened, which may indicate unease");
  }
  if (features.weight === "forward") {
    lines.push("The head is lowered ahead of the shoulders, which suggests weight shifted forward");
  }
  if (features.mouth === "tongue-out") {
    lines.push(
      "The tongue is showing. Panting can go with play or excitement, and also with heat or effort, so it is weighed lightly",
    );
  }
  if (features.mouth === "open") {
    lines.push("The mouth appears open, which may go with a relaxed or excited state");
  }
  if (lines.length === 0) {
    lines.push("The visible posture is ambiguous, so the estimate stays uncertain");
  }
  return lines.slice(0, 5);
}

function nextStep(state: LikelyState): string {
  if (state === "distress" || state === "discomfort") {
    return "Consider consulting a veterinarian or certified animal behaviorist";
  }
  if (state === "uncertain") {
    return "Keep the dog fully in frame and capture a little longer";
  }
  return "Continue observing. Another session may clarify the estimate";
}

function arousalFor(
  state: LikelyState,
  motion: TailMotion,
  features: PostureFeatures,
): BehaviorEstimate["arousal"] {
  if (state === "play" || state === "distress" || state === "frustration") return "high";
  if (state === "alert") return features.weight === "back" ? "high" : "medium";
  if (state === "attention-seeking") return motion === "rapid" ? "high" : "medium";
  if (state === "discomfort") return "low";
  return "low";
}

function valenceFor(state: LikelyState): BehaviorEstimate["valence"] {
  if (state === "play" || state === "attention-seeking") return "positive";
  if (state === "frustration" || state === "distress" || state === "discomfort") return "negative";
  return "neutral";
}

function hiddenFeatures(): PostureFeatures {
  return {
    tailCarriage: "unknown",
    earSet: "unknown",
    body: "unknown",
    weight: "unknown",
    mouth: "unknown",
    tailOffset: null,
    meanConfidence: 0,
    dogVisible: false,
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
