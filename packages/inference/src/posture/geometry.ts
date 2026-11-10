import {
  KEYPOINT_CONFIDENCE_MIN,
  keypointByName,
  type DogKeypoint,
  type DogKeypointName,
  type DogPose,
} from "./skeleton.js";

export const TORSO_MIN = 0.08;
export const PLAY_BOW_SPINE_DROP = 0.28;
export const PLAY_BOW_ELBOW_MAX = 2.3;
export const PLAY_BOW_STIFLE_MIN = 1.8;
export const LYING_LEG_MAX = 0.55;
export const CROUCH_STIFLE_MAX = 1.85;
export const CROUCH_ELBOW_MAX = 2.1;
export const CROUCH_LEG_MAX = 0.9;
/** Tail offset below this (above the back) is a high carriage. */
export const TAIL_HIGH_MAX = -0.18;
export const TAIL_LOW_MIN = 0.18;
export const TAIL_TUCK_X = -0.05;
export const TAIL_TUCK_Y = 0.08;
export const EAR_FORWARD_X = 0.02;
export const EAR_FORWARD_Y = 0.08;
export const EAR_FLAT_X = -0.02;
export const EAR_FLAT_Y = 0.05;
export const EAR_BACK_X = -0.01;
export const WEIGHT_FORWARD_Y = 0.15;
export const WEIGHT_BACK_Y = -0.08;
export const TAIL_MOTION_SLOW = 0.04;
export const TAIL_MOTION_RAPID = 0.11;
export const MOTION_MIN_FRAMES = 4;
/** The tail midpoint sits about halfway out, so its offsets are doubled to read like the tip. */
export const TAIL_MID_REACH = 0.5;
/**
 * Ear base-to-tip direction in the spine frame, as unit components toward the
 * head (x) and up (y). A drop ear hanging down reads neutral, not flattened.
 */
export const EAR_DIR_FLAT_X = -0.5;
export const EAR_DIR_FLAT_UP = 0.5;
export const EAR_DIR_BACK_X = -0.2;
export const EAR_DIR_FORWARD_X = 0.15;
export const EAR_DIR_FORWARD_UP = 0.3;
/** Nose-to-chin gap over torso length. */
export const MOUTH_OPEN_MIN = 0.16;

export type TailCarriage = "high" | "level" | "low" | "tucked" | "unknown";
export type EarSet = "forward" | "neutral" | "back" | "flattened" | "unknown";
export type BodyPosture = "standing" | "play-bow" | "crouched" | "lying" | "unknown";
export type WeightShift = "forward" | "centered" | "back" | "unknown";
export type TailMotion = "still" | "slow" | "rapid" | "unknown";
export type MouthState = "closed" | "open" | "tongue-out" | "unknown";

export interface PostureFeatures {
  tailCarriage: TailCarriage;
  earSet: EarSet;
  body: BodyPosture;
  weight: WeightShift;
  mouth: MouthState;
  /** Tail-tip height in the spine frame, divided by torso length. Negative sits above the back. */
  tailOffset: number | null;
  meanConfidence: number;
  dogVisible: boolean;
}

interface Point {
  x: number;
  y: number;
}

interface Basis {
  len: number;
  dx: number;
  dy: number;
}

function usable(kp: DogKeypoint | undefined): kp is DogKeypoint {
  return kp !== undefined && kp.confidence >= KEYPOINT_CONFIDENCE_MIN;
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function jointAngle(a: Point, b: Point, c: Point): number | null {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const n1 = Math.hypot(v1x, v1y);
  const n2 = Math.hypot(v2x, v2y);
  if (n1 < 1e-4 || n2 < 1e-4) return null;
  const cos = Math.min(1, Math.max(-1, (v1x * v2x + v1y * v2y) / (n1 * n2)));
  return Math.acos(cos);
}

function spineBasis(origin: Point, toward: Point): Basis | null {
  const dx = toward.x - origin.x;
  const dy = toward.y - origin.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return null;
  return { len, dx, dy };
}

/**
 * +x points toward the head. +y points image-down once the spine is horizontal,
 * whichever way the dog faces.
 */
function toSpine(point: Point, origin: Point, basis: Basis): Point {
  const px = point.x - origin.x;
  const py = point.y - origin.y;
  const facing = basis.dx < 0 ? -1 : 1;
  return {
    x: (px * basis.dx + py * basis.dy) / basis.len,
    y: (facing * (-px * basis.dy + py * basis.dx)) / basis.len,
  };
}

function sideScore(pose: DogPose, side: "left" | "right"): number {
  const names: readonly DogKeypointName[] =
    side === "left"
      ? ["left_elbow", "left_front_paw", "left_stifle", "left_hock", "left_hind_paw"]
      : ["right_elbow", "right_front_paw", "right_stifle", "right_hock", "right_hind_paw"];
  let score = 0;
  for (const name of names) {
    const kp = keypointByName(pose, name);
    if (usable(kp)) score += kp.confidence;
  }
  return score;
}

function pickSide(
  pose: DogPose,
  side: "left" | "right",
  leftName: DogKeypointName,
  rightName: DogKeypointName,
): DogKeypoint | undefined {
  const preferred = keypointByName(pose, side === "left" ? leftName : rightName);
  if (usable(preferred)) return preferred;
  const other = keypointByName(pose, side === "left" ? rightName : leftName);
  return usable(other) ? other : undefined;
}

/** Ear tip with the base from the same side, preferring the side facing the camera. */
function pickEar(
  pose: DogPose,
  side: "left" | "right",
): { tip: DogKeypoint | undefined; base: DogKeypoint | undefined } {
  const order: ("left" | "right")[] = side === "left" ? ["left", "right"] : ["right", "left"];
  for (const s of order) {
    const tip = keypointByName(pose, s === "left" ? "left_ear_tip" : "right_ear_tip");
    if (usable(tip)) {
      const base = keypointByName(pose, s === "left" ? "left_ear_base" : "right_ear_base");
      return { tip, base: usable(base) ? base : undefined };
    }
  }
  return { tip: undefined, base: undefined };
}

function meanConfidence(points: readonly (DogKeypoint | undefined)[], pose: DogPose): number {
  const visible = points.filter(usable);
  if (visible.length === 0) {
    if (pose.keypoints.length === 0) return 0;
    let sum = 0;
    for (const kp of pose.keypoints) sum += kp.confidence;
    return sum / pose.keypoints.length;
  }
  let sum = 0;
  for (const kp of visible) sum += kp.confidence;
  return sum / visible.length;
}

const UNKNOWN: Omit<PostureFeatures, "meanConfidence"> = {
  tailCarriage: "unknown",
  earSet: "unknown",
  body: "unknown",
  weight: "unknown",
  mouth: "unknown",
  tailOffset: null,
  dogVisible: false,
};

/** Angles and lengths are only meaningful in true proportions, so x is rescaled to height units. */
function inTrueProportions(pose: DogPose): DogPose {
  const aspect = pose.aspect;
  if (aspect === undefined || aspect === 1 || !(aspect > 0)) return pose;
  return {
    ...pose,
    keypoints: pose.keypoints.map((kp) => ({ ...kp, x: kp.x * aspect })),
  };
}

export function featuresFromPose(input: DogPose): PostureFeatures {
  const pose = inTrueProportions(input);
  const withers = keypointByName(pose, "withers");
  const tailBase = keypointByName(pose, "tail_base");
  const hidden = (confidence: number): PostureFeatures => ({
    ...UNKNOWN,
    meanConfidence: confidence,
  });

  if (!usable(withers) || !usable(tailBase) || pose.instanceCount < 1) {
    return hidden(meanConfidence([withers, tailBase], pose));
  }

  const basis = spineBasis(tailBase, withers);
  if (!basis || basis.len < TORSO_MIN) {
    return hidden(meanConfidence([withers, tailBase], pose));
  }

  const side: "left" | "right" =
    sideScore(pose, "left") >= sideScore(pose, "right") ? "left" : "right";
  const nose = keypointByName(pose, "nose");
  const tailTip = keypointByName(pose, "tail_tip");
  const tailMid = keypointByName(pose, "tail_mid");
  const { tip: ear, base: earBase } = pickEar(pose, side);
  const chin = keypointByName(pose, "chin");
  const tongue = keypointByName(pose, "tongue_tip");
  const elbow = pickSide(pose, side, "left_elbow", "right_elbow");
  const frontPaw = pickSide(pose, side, "left_front_paw", "right_front_paw");
  const stifle = pickSide(pose, side, "left_stifle", "right_stifle");
  const hock = pickSide(pose, side, "left_hock", "right_hock");
  const hindPaw = pickSide(pose, side, "left_hind_paw", "right_hind_paw");

  const elbowAngle =
    usable(elbow) && usable(frontPaw) ? jointAngle(withers, elbow, frontPaw) : null;
  const stifleAngle = usable(stifle) && usable(hock) ? jointAngle(tailBase, stifle, hock) : null;
  const frontLen = usable(frontPaw) ? dist(withers, frontPaw) / basis.len : null;
  const hindLen = usable(hindPaw) ? dist(tailBase, hindPaw) / basis.len : null;
  const spineDrop = (withers.y - tailBase.y) / basis.len;

  let body: BodyPosture = "standing";
  if (
    spineDrop > PLAY_BOW_SPINE_DROP &&
    elbowAngle !== null &&
    elbowAngle < PLAY_BOW_ELBOW_MAX &&
    (stifleAngle === null || stifleAngle > PLAY_BOW_STIFLE_MIN)
  ) {
    body = "play-bow";
  } else if (
    frontLen !== null &&
    hindLen !== null &&
    frontLen < LYING_LEG_MAX &&
    hindLen < LYING_LEG_MAX
  ) {
    body = "lying";
  } else if (
    stifleAngle !== null &&
    stifleAngle < CROUCH_STIFLE_MAX &&
    elbowAngle !== null &&
    elbowAngle < CROUCH_ELBOW_MAX &&
    frontLen !== null &&
    frontLen < CROUCH_LEG_MAX
  ) {
    body = "crouched";
  } else if (frontLen === null && hindLen === null && elbowAngle === null) {
    body = "unknown";
  }

  let tailCarriage: TailCarriage = "unknown";
  let tailOffset: number | null = null;
  const tailPoint = usable(tailTip) ? tailTip : usable(tailMid) ? tailMid : undefined;
  if (tailPoint) {
    const reach = tailPoint === tailTip ? 1 : TAIL_MID_REACH;
    const tip = toSpine(tailPoint, tailBase, basis);
    const tailX = tip.x / basis.len / reach;
    const tailY = tip.y / basis.len / reach;
    tailOffset = tailY;
    if (tailX > TAIL_TUCK_X && tailY > TAIL_TUCK_Y) tailCarriage = "tucked";
    else if (tailY < TAIL_HIGH_MAX) tailCarriage = "high";
    else if (tailY > TAIL_LOW_MIN) tailCarriage = "low";
    else tailCarriage = "level";
  }

  let earSet: EarSet = "unknown";
  if (usable(ear) && usable(earBase)) {
    const tipPt = toSpine(ear, tailBase, basis);
    const basePt = toSpine(earBase, tailBase, basis);
    const dx = tipPt.x - basePt.x;
    const up = basePt.y - tipPt.y;
    const len = Math.hypot(dx, up);
    if (len > 1e-4) {
      const ux = dx / len;
      const uy = up / len;
      if (ux < EAR_DIR_FLAT_X && uy < EAR_DIR_FLAT_UP) earSet = "flattened";
      else if (ux < EAR_DIR_BACK_X) earSet = "back";
      else if (ux > EAR_DIR_FORWARD_X && uy > EAR_DIR_FORWARD_UP) earSet = "forward";
      else earSet = "neutral";
    }
  } else if (usable(ear)) {
    const earPt = toSpine(ear, tailBase, basis);
    const withersPt = toSpine(withers, tailBase, basis);
    const earX = (earPt.x - withersPt.x) / basis.len;
    const earY = (earPt.y - withersPt.y) / basis.len;
    if (earX > EAR_FORWARD_X && earY < EAR_FORWARD_Y) earSet = "forward";
    else if (earX < EAR_FLAT_X && earY > EAR_FLAT_Y) earSet = "flattened";
    else if (earX < EAR_BACK_X) earSet = "back";
    else earSet = "neutral";
  }

  let mouth: MouthState = "unknown";
  if (usable(tongue)) {
    mouth = "tongue-out";
  } else if (usable(nose) && usable(chin)) {
    mouth = dist(nose, chin) / basis.len >= MOUTH_OPEN_MIN ? "open" : "closed";
  }

  let weight: WeightShift = "unknown";
  if (usable(nose)) {
    const nosePt = toSpine(nose, tailBase, basis);
    const withersPt = toSpine(withers, tailBase, basis);
    const noseY = (nosePt.y - withersPt.y) / basis.len;
    if (noseY > WEIGHT_FORWARD_Y) weight = "forward";
    else if (noseY < WEIGHT_BACK_Y) weight = "back";
    else weight = "centered";
  }

  return {
    tailCarriage,
    earSet,
    body,
    weight,
    mouth,
    tailOffset,
    meanConfidence: meanConfidence(
      [withers, tailBase, nose, ear, earBase, tailPoint, elbow, frontPaw, stifle, hindPaw],
      pose,
    ),
    dogVisible: true,
  };
}

export function tailMotionFrom(samples: readonly PostureFeatures[]): TailMotion {
  const offsets: number[] = [];
  for (const sample of samples) {
    if (sample.tailOffset !== null) offsets.push(sample.tailOffset);
  }
  if (offsets.length < MOTION_MIN_FRAMES) return "unknown";
  const spread = stddev(offsets);
  if (spread >= TAIL_MOTION_RAPID) return "rapid";
  if (spread >= TAIL_MOTION_SLOW) return "slow";
  return "still";
}

function stddev(values: readonly number[]): number {
  let sum = 0;
  for (const value of values) sum += value;
  const mean = sum / values.length;
  let acc = 0;
  for (const value of values) {
    const delta = value - mean;
    acc += delta * delta;
  }
  return Math.sqrt(acc / values.length);
}
