/** 17-point dog skeleton shared by the pose network and the on-device posture head. */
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
] as const;

export type DogKeypointName = (typeof DOG_KEYPOINTS)[number];

/** Bones drawn over the camera frame. Order is the overlay draw order. */
export const DOG_BONES = [
  ["left_ear_tip", "nose"],
  ["right_ear_tip", "nose"],
  ["nose", "withers"],
  ["withers", "loin"],
  ["loin", "tail_base"],
  ["tail_base", "tail_tip"],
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

/** Line segments for keypoints that clear the visibility threshold. */
export function skeletonSegments(pose: DogPose): SkeletonSegment[] {
  const segments: SkeletonSegment[] = [];
  for (const [from, to] of DOG_BONES) {
    const a = keypointByName(pose, from);
    const b = keypointByName(pose, to);
    if (!a || !b) continue;
    if (a.confidence < KEYPOINT_CONFIDENCE_MIN || b.confidence < KEYPOINT_CONFIDENCE_MIN) {
      continue;
    }
    segments.push({
      from,
      to,
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      confidence: Math.min(a.confidence, b.confidence),
    });
  }
  return segments;
}
