import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrameOutput, type CameraFrameOutput, type Frame } from "react-native-vision-camera";
import { createSynchronizable, scheduleOnRN } from "react-native-worklets";
import { createDogPoseDetector, type AnimalPoseObservation } from "@unbundle/native-dog-ml";
import {
  poseFromAppleObservations,
  rotateSquareRgbToUpright,
  uprightAspect,
  type DogPose,
  type FrameOrientation,
} from "@unbundle/inference";
import {
  ANDROID_POSE_KEYPOINT_MODEL,
  ANDROID_POSE_SOURCE_SIZE,
  androidPrototypeConfig,
  loadAndroidPrototype,
  type AndroidPrototype,
} from "../lib/androidPosePrototype";

export const APPLE_KEYPOINT_MODEL = "apple-vision-animal-pose";
/** About 8 poses a second, which fills the 8-frame posture window in one second. */
const MIN_FRAME_INTERVAL_MS = 120;

export interface LiveDogPose {
  keypointModel: string;
  frameOutput: CameraFrameOutput;
}

/**
 * Picks the on-device keypoint source for this build: Apple Vision on iOS 17+,
 * the flagged TFLite prototype on Android, otherwise none. Poses go to the
 * latest `onPose` on the JS thread; frames never leave the device.
 */
export function useLiveDogPose(onPose: (pose: DogPose) => void): LiveDogPose | null {
  const detector = useMemo(() => createDogPoseDetector(), []);
  const [android, setAndroid] = useState<AndroidPrototype | null>(null);
  const onPoseRef = useRef(onPose);
  onPoseRef.current = onPose;

  const busy = useMemo(() => createSynchronizable(false), []);
  const lastSentMs = useMemo(() => createSynchronizable(0), []);

  useEffect(() => {
    if (detector || !androidPrototypeConfig()) return;
    let cancelled = false;
    void loadAndroidPrototype().then((loaded) => {
      if (!cancelled) setAndroid(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [detector]);

  const handleApple = useCallback(
    (
      observations: AnimalPoseObservation[],
      width: number,
      height: number,
      orientation: FrameOrientation,
      timestampMs: number,
    ) => {
      try {
        onPoseRef.current(
          poseFromAppleObservations(observations, {
            timestampMs,
            aspect: uprightAspect(width, height, orientation),
          }),
        );
      } finally {
        busy.setBlocking(false);
      }
    },
    [busy],
  );

  const handleAndroid = useCallback(
    (
      pixels: ArrayBuffer,
      width: number,
      height: number,
      orientation: FrameOrientation,
      timestampMs: number,
    ) => {
      if (!android) {
        busy.setBlocking(false);
        return;
      }
      const rgb = rotateSquareRgbToUpright(
        new Uint8Array(pixels),
        ANDROID_POSE_SOURCE_SIZE,
        orientation,
      );
      android.pipeline
        .estimate({
          rgb,
          size: ANDROID_POSE_SOURCE_SIZE,
          aspect: uprightAspect(width, height, orientation),
          timestampMs,
        })
        .then((estimate) => onPoseRef.current(estimate.pose))
        .catch((error: unknown) => console.warn("Android pose estimate failed", error))
        .finally(() => busy.setBlocking(false));
    },
    [android, busy],
  );

  const resizer = android?.resizer ?? null;

  const onFrame = useCallback(
    (frame: Frame) => {
      "worklet";
      try {
        const now = Date.now();
        if (busy.getDirty() || now - lastSentMs.getDirty() < MIN_FRAME_INTERVAL_MS) return;
        if (detector) {
          busy.setBlocking(true);
          lastSentMs.setBlocking(now);
          const observations = detector.detect(frame);
          scheduleOnRN(
            handleApple,
            observations,
            frame.width,
            frame.height,
            frame.orientation,
            now,
          );
        } else if (resizer) {
          busy.setBlocking(true);
          lastSentMs.setBlocking(now);
          const resized = resizer.resize(frame);
          const pixels = resized.getPixelBuffer().slice(0);
          resized.dispose();
          scheduleOnRN(handleAndroid, pixels, frame.width, frame.height, frame.orientation, now);
        }
      } catch {
        busy.setBlocking(false);
      } finally {
        frame.dispose();
      }
    },
    [busy, lastSentMs, detector, resizer, handleApple, handleAndroid],
  );

  const frameOutput = useFrameOutput({
    pixelFormat: "yuv",
    enablePhysicalBufferRotation: true,
    enablePreviewSizedOutputBuffers: true,
    dropFramesWhileBusy: true,
    onFrame,
    onFrameDropped: () => {},
  });

  if (detector) return { keypointModel: APPLE_KEYPOINT_MODEL, frameOutput };
  if (android) return { keypointModel: ANDROID_POSE_KEYPOINT_MODEL, frameOutput };
  return null;
}
