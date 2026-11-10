import type { HybridObject } from "react-native-nitro-modules";
import type { Frame } from "react-native-vision-camera";

/** One Apple Vision animal joint in the upright frame, origin top-left, 0..1. */
export interface AnimalJoint {
  /** `VNAnimalBodyPoseObservation.JointName` in camelCase, e.g. `leftEarTop`. */
  name: string;
  x: number;
  y: number;
  confidence: number;
}

export interface AnimalPoseObservation {
  confidence: number;
  joints: AnimalJoint[];
}

export interface DogPoseDetector extends HybridObject<{ ios: "swift" }> {
  /** False below iOS 17, where `VNDetectAnimalBodyPoseRequest` is unavailable. */
  readonly isSupported: boolean;
  /** Runs synchronously on the frame thread. Returns at most two animals. */
  detect(frame: Frame): AnimalPoseObservation[];
}
