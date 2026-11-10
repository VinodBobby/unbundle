import type { DogPose } from "../skeleton.js";
import { mean, midpoint, toDogPose, type PartialSkeleton, type SourcePoint } from "./common.js";

/** AP-10K keypoint order, as emitted by RTMPose AP-10K checkpoints. */
export const AP10K_KEYPOINTS = [
  "left_eye",
  "right_eye",
  "nose",
  "neck",
  "root_of_tail",
  "left_shoulder",
  "left_elbow",
  "left_front_paw",
  "right_shoulder",
  "right_elbow",
  "right_front_paw",
  "left_hip",
  "left_knee",
  "left_back_paw",
  "right_hip",
  "right_knee",
  "right_back_paw",
] as const;

/**
 * Map AP-10K points onto the 22-point contract.
 *
 * On side-view dogs RTMPose AP-10K places "shoulder" mid-foreleg, "hip" at the
 * stifle and "knee" at the hock, so those are the joints used. AP-10K has no ear
 * tips or tail tip, so ear set and tail carriage come back unknown. Withers is
 * the neck point.
 */
export function poseFromAp10k(
  points: readonly SourcePoint[],
  frame: { timestampMs: number; instanceCount: number; aspect: number },
): DogPose {
  const at = (index: number): SourcePoint | undefined => points[index];
  const withers = at(3) ?? mean([at(5), at(8)]);
  const skeleton: PartialSkeleton = {
    nose: at(2),
    withers,
    left_elbow: at(5),
    right_elbow: at(8),
    left_front_paw: at(7),
    right_front_paw: at(10),
    tail_base: at(4),
    left_stifle: at(11),
    right_stifle: at(14),
    left_hock: at(12),
    right_hock: at(15),
    left_hind_paw: at(13),
    right_hind_paw: at(16),
  };
  skeleton.loin = midpoint(withers, at(4));
  return toDogPose(skeleton, frame);
}
