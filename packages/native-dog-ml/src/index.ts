import { Platform } from "react-native";
import { NitroModules } from "react-native-nitro-modules";
import type { DogPoseDetector } from "./specs/DogPoseDetector.nitro";

export type {
  AnimalJoint,
  AnimalPoseObservation,
  DogPoseDetector,
} from "./specs/DogPoseDetector.nitro";

/** Null on Android and on iOS below 17. */
export function createDogPoseDetector(): DogPoseDetector | null {
  if (Platform.OS !== "ios") return null;
  try {
    const detector = NitroModules.createHybridObject<DogPoseDetector>("DogPoseDetector");
    return detector.isSupported ? detector : null;
  } catch {
    return null;
  }
}
