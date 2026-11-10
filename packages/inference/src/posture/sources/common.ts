import {
  DOG_KEYPOINTS,
  type DogKeypoint,
  type DogKeypointName,
  type DogPose,
} from "../skeleton.js";

export interface SourcePoint {
  x: number;
  y: number;
  confidence: number;
}

export type PartialSkeleton = Partial<Record<DogKeypointName, SourcePoint>>;

export function distance(a: SourcePoint, b: SourcePoint, aspect: number): number {
  return Math.hypot((a.x - b.x) * aspect, a.y - b.y);
}

export function midpoint(
  a: SourcePoint | undefined,
  b: SourcePoint | undefined,
): SourcePoint | undefined {
  if (!a || !b) return undefined;
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    confidence: Math.min(a.confidence, b.confidence),
  };
}

export function mean(points: readonly (SourcePoint | undefined)[]): SourcePoint | undefined {
  const present = points.filter((p): p is SourcePoint => p !== undefined);
  if (present.length === 0) return undefined;
  let x = 0;
  let y = 0;
  let confidence = Infinity;
  for (const p of present) {
    x += p.x;
    y += p.y;
    confidence = Math.min(confidence, p.confidence);
  }
  return { x: x / present.length, y: y / present.length, confidence };
}

/** Fills every contract keypoint, using zero confidence where the source had nothing. */
export function toDogPose(
  skeleton: PartialSkeleton,
  meta: { timestampMs: number; instanceCount: number; aspect: number },
): DogPose {
  const keypoints: DogKeypoint[] = DOG_KEYPOINTS.map((name) => {
    const point = skeleton[name];
    if (!point) return { name, x: 0, y: 0, confidence: 0 };
    return {
      name,
      x: clamp01(point.x),
      y: clamp01(point.y),
      confidence: clamp01(point.confidence),
    };
  });
  return {
    keypoints,
    instanceCount: meta.instanceCount,
    timestampMs: meta.timestampMs,
    aspect: meta.aspect,
  };
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}
