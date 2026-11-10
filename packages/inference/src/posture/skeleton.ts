/**
 * 22-point dog skeleton shared by the pose network and the on-device posture head.
 * Points 18-22 were appended, so the first 17 indices are unchanged.
 */
export const DOG_KEYPOINTS = [
  "nose",
  "left_ear_tip",
  "right_ear_tip",
  "withers",
  "left_elbow",
  "right_elbow",
  "left_front_paw",
  "right_front_paw",
  "loin",
  "tail_base",
  "tail_tip",
  "left_stifle",
  "right_stifle",
  "left_hock",
  "right_hock",
  "left_hind_paw",
  "right_hind_paw",
  "left_ear_base",
  "right_ear_base",
  "tail_mid",
  "chin",
  "tongue_tip",
] as const;

export type DogKeypointName = (typeof DOG_KEYPOINTS)[number];

/** Bones drawn over the camera frame. Order is the overlay draw order. */
export const DOG_BONES = [
  ["nose", "left_ear_base"],
  ["left_ear_base", "left_ear_tip"],
  ["nose", "right_ear_base"],
  ["right_ear_base", "right_ear_tip"],
  ["nose", "chin"],
  ["chin", "tongue_tip"],
  ["nose", "withers"],
  ["withers", "loin"],
  ["loin", "tail_base"],
  ["tail_base", "tail_mid"],
  ["tail_mid", "tail_tip"],
  ["withers", "left_elbow"],
  ["left_elbow", "left_front_paw"],
  ["withers", "right_elbow"],
  ["right_elbow", "right_front_paw"],
  ["tail_base", "left_stifle"],
  ["left_stifle", "left_hock"],
  ["left_hock", "left_hind_paw"],
  ["tail_base", "right_stifle"],
  ["right_stifle", "right_hock"],
  ["right_hock", "right_hind_paw"],
] as const satisfies readonly (readonly [DogKeypointName, DogKeypointName])[];

/**
 * Drawn only when the middle point is not visible, so sources without ear
 * bases or a tail midpoint still show the ear and tail lines.
 */
export const DOG_BRIDGE_BONES = [
  ["nose", "left_ear_tip", "left_ear_base"],
  ["nose", "right_ear_tip", "right_ear_base"],
  ["tail_base", "tail_tip", "tail_mid"],
] as const satisfies readonly (readonly [DogKeypointName, DogKeypointName, DogKeypointName])[];

export const KEYPOINT_CONFIDENCE_MIN = 0.35;

export interface DogKeypoint {
  name: DogKeypointName;
  /** Horizontal position in the image, 0 at the left edge and 1 at the right edge. */
  x: number;
  /** Vertical position in the image, 0 at the top edge and 1 at the bottom edge. */
  y: number;
  confidence: number;
}

export interface DogPose {
  keypoints: readonly DogKeypoint[];
  /** Dogs the pose model places in frame. Zero means no dog. */
  instanceCount: number;
  timestampMs: number;
  /** Width over height of the upright source image. Omitted means square. */
  aspect?: number;
}

export interface SkeletonSegment {
  from: DogKeypointName;
  to: DogKeypointName;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  confidence: number;
}

export function keypointByName(pose: DogPose, name: DogKeypointName): DogKeypoint | undefined {
  return pose.keypoints.find((kp) => kp.name === name);
}

export function emptyPose(timestampMs: number): DogPose {
  return {
    timestampMs,
    instanceCount: 0,
    keypoints: DOG_KEYPOINTS.map((name) => ({
      name,
      x: 0,
      y: 0,
      confidence: 0,
    })),
  };
}

function visibleKeypoint(pose: DogPose, name: DogKeypointName): DogKeypoint | undefined {
  const kp = keypointByName(pose, name);
  return kp && kp.confidence >= KEYPOINT_CONFIDENCE_MIN ? kp : undefined;
}

/** Line segments for keypoints that clear the visibility threshold. */
export function skeletonSegments(pose: DogPose): SkeletonSegment[] {
  const segments: SkeletonSegment[] = [];
  const push = (from: DogKeypointName, to: DogKeypointName) => {
    const a = visibleKeypoint(pose, from);
    const b = visibleKeypoint(pose, to);
    if (!a || !b) return;
    segments.push({
      from,
      to,
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      confidence: Math.min(a.confidence, b.confidence),
    });
  };
  for (const [from, to] of DOG_BONES) push(from, to);
  for (const [from, to, via] of DOG_BRIDGE_BONES) {
    if (!visibleKeypoint(pose, via)) push(from, to);
  }
  return segments;
}
