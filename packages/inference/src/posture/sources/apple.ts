import { emptyPose, KEYPOINT_CONFIDENCE_MIN, type DogPose } from "../skeleton.js";
import {
  distance,
  mean,
  midpoint,
  toDogPose,
  type PartialSkeleton,
  type SourcePoint,
} from "./common.js";

/** Apple Vision `VNAnimalBodyPoseObservation.JointName`, camelCase, as sent by `@unbundle/native-dog-ml`. */
export const APPLE_ANIMAL_JOINTS = [
  "nose",
  "neck",
  "leftEye",
  "rightEye",
  "leftEarTop",
  "leftEarMiddle",
  "leftEarBottom",
  "rightEarTop",
  "rightEarMiddle",
  "rightEarBottom",
  "leftFrontElbow",
  "rightFrontElbow",
  "leftFrontKnee",
  "rightFrontKnee",
  "leftFrontPaw",
  "rightFrontPaw",
  "leftBackElbow",
  "rightBackElbow",
  "leftBackKnee",
  "rightBackKnee",
  "leftBackPaw",
  "rightBackPaw",
  "tailTop",
  "tailMiddle",
  "tailBottom",
] as const;

export type AppleAnimalJointName = (typeof APPLE_ANIMAL_JOINTS)[number];

export interface AppleAnimalJoint {
  name: string;
  /** Upright frame, origin top-left, 0..1. */
  x: number;
  y: number;
  confidence: number;
}

export interface AppleAnimalObservation {
  confidence: number;
  joints: readonly AppleAnimalJoint[];
}

/** Vision reports up to two animals; weaker extra detections are not counted as a second dog. */
export const APPLE_INSTANCE_CONFIDENCE_MIN = 0.3;

/**
 * Map Apple Vision joints onto the 22-point contract. Ear base and tip come
 * from `EarBottom` and `EarTop`; Vision has no chin or tongue joint.
 *
 * Apple does not document which tail end `tailTop` is, or whether `backElbow`
 * or `backKnee` is the stifle, so both are resolved from geometry: the tail
 * base is the end nearer the hind legs, and the stifle is the hind joint nearer
 * the tail base.
 */
export function poseFromAppleObservations(
  observations: readonly AppleAnimalObservation[],
  frame: { timestampMs: number; aspect: number },
): DogPose {
  const counted = observations.filter((o) => o.confidence >= APPLE_INSTANCE_CONFIDENCE_MIN);
  const best = [...observations].sort((a, b) => b.confidence - a.confidence)[0];
  if (!best) return { ...emptyPose(frame.timestampMs), aspect: frame.aspect };

  const joints = jointMap(best.joints);
  const aspect = frame.aspect;
  const skeleton: PartialSkeleton = {
    nose: joints.nose,
    left_ear_tip: joints.leftEarTop,
    right_ear_tip: joints.rightEarTop,
    left_ear_base: joints.leftEarBottom,
    right_ear_base: joints.rightEarBottom,
    withers: joints.neck,
    left_elbow: joints.leftFrontElbow,
    right_elbow: joints.rightFrontElbow,
    left_front_paw: joints.leftFrontPaw,
    right_front_paw: joints.rightFrontPaw,
    left_hind_paw: joints.leftBackPaw,
    right_hind_paw: joints.rightBackPaw,
  };

  const hindUpper = mean([
    joints.leftBackElbow,
    joints.rightBackElbow,
    joints.leftBackKnee,
    joints.rightBackKnee,
  ]);
  const tail = orderTail(joints.tailTop, joints.tailBottom, hindUpper, aspect);
  skeleton.tail_base = tail.base;
  skeleton.tail_mid = joints.tailMiddle;
  skeleton.tail_tip = tail.tip;

  const left = orderHindLeg(joints.leftBackElbow, joints.leftBackKnee, tail.base, aspect);
  const right = orderHindLeg(joints.rightBackElbow, joints.rightBackKnee, tail.base, aspect);
  skeleton.left_stifle = left.stifle;
  skeleton.left_hock = left.hock;
  skeleton.right_stifle = right.stifle;
  skeleton.right_hock = right.hock;
  skeleton.loin = midpoint(skeleton.withers, skeleton.tail_base);

  return toDogPose(skeleton, {
    timestampMs: frame.timestampMs,
    instanceCount: Math.max(1, counted.length),
    aspect,
  });
}

function jointMap(
  joints: readonly AppleAnimalJoint[],
): Partial<Record<AppleAnimalJointName, SourcePoint>> {
  const map: Partial<Record<AppleAnimalJointName, SourcePoint>> = {};
  for (const joint of joints) {
    if (!(APPLE_ANIMAL_JOINTS as readonly string[]).includes(joint.name)) continue;
    map[joint.name as AppleAnimalJointName] = {
      x: joint.x,
      y: joint.y,
      confidence: joint.confidence,
    };
  }
  return map;
}

function visible(point: SourcePoint | undefined): point is SourcePoint {
  return point !== undefined && point.confidence >= KEYPOINT_CONFIDENCE_MIN;
}

function orderTail(
  top: SourcePoint | undefined,
  bottom: SourcePoint | undefined,
  hindUpper: SourcePoint | undefined,
  aspect: number,
): { base?: SourcePoint; tip?: SourcePoint } {
  if (!visible(top) || !visible(bottom) || !hindUpper) {
    return { base: top, tip: bottom };
  }
  return distance(top, hindUpper, aspect) <= distance(bottom, hindUpper, aspect)
    ? { base: top, tip: bottom }
    : { base: bottom, tip: top };
}

function orderHindLeg(
  elbow: SourcePoint | undefined,
  knee: SourcePoint | undefined,
  tailBase: SourcePoint | undefined,
  aspect: number,
): { stifle?: SourcePoint; hock?: SourcePoint } {
  if (!visible(elbow) || !visible(knee) || !visible(tailBase)) {
    return { stifle: elbow, hock: knee };
  }
  return distance(elbow, tailBase, aspect) <= distance(knee, tailBase, aspect)
    ? { stifle: elbow, hock: knee }
    : { stifle: knee, hock: elbow };
}
