import { Platform } from "react-native";
import { AP10K_PIPELINE_LABEL, Ap10kPosePipeline } from "@unbundle/inference";
import type { Resizer } from "react-native-vision-camera-resizer";

/** Side of the square RGB buffer the resizer hands to the pipeline. */
export const ANDROID_POSE_SOURCE_SIZE = 512;
export const ANDROID_POSE_KEYPOINT_MODEL = AP10K_PIPELINE_LABEL;

/** TensorFlow Task Library EfficientDet-Lite0 with post-processing, Apache-2.0. */
const DEFAULT_DETECTOR_URL =
  "https://storage.googleapis.com/download.tensorflow.org/models/tflite/task_library/object_detection/android/lite-model_efficientdet_lite0_detection_metadata_1.tflite";

export interface AndroidPrototypeConfig {
  detectorUrl: string;
  poseUrl: string;
}

/**
 * Internal builds only. The RTMPose AP-10K checkpoint's commercial terms are
 * unresolved (open-mmlab/mmpose#3276), so its weights are fetched from an
 * internal URL at runtime rather than bundled into a store binary.
 */
export function androidPrototypeConfig(): AndroidPrototypeConfig | null {
  if (Platform.OS !== "android") return null;
  if (process.env.EXPO_PUBLIC_ANDROID_POSE_PROTOTYPE !== "1") return null;
  const poseUrl = process.env.EXPO_PUBLIC_POSE_RTMPOSE_URL;
  if (!poseUrl) return null;
  return {
    detectorUrl: process.env.EXPO_PUBLIC_POSE_DETECTOR_URL || DEFAULT_DETECTOR_URL,
    poseUrl,
  };
}

export interface AndroidPrototype {
  pipeline: Ap10kPosePipeline;
  resizer: Resizer;
}

let loading: Promise<AndroidPrototype | null> | null = null;

/** Loads once per app process. Resolves null when the device or build cannot run it. */
export function loadAndroidPrototype(): Promise<AndroidPrototype | null> {
  const config = androidPrototypeConfig();
  if (!config) return Promise.resolve(null);
  if (!loading) {
    loading = load(config).catch((error: unknown) => {
      console.warn("Android pose prototype unavailable", error);
      loading = null;
      return null;
    });
  }
  return loading;
}

async function load(config: AndroidPrototypeConfig): Promise<AndroidPrototype | null> {
  const resizerModule = await import("react-native-vision-camera-resizer");
  if (!resizerModule.isResizerAvailable()) return null;
  const { loadTensorflowModel } = await import("react-native-fast-tflite");
  const [detector, pose, resizer] = await Promise.all([
    loadTensorflowModel({ url: config.detectorUrl }, []),
    loadTensorflowModel({ url: config.poseUrl }, []),
    resizerModule.createResizer({
      width: ANDROID_POSE_SOURCE_SIZE,
      height: ANDROID_POSE_SOURCE_SIZE,
      channelOrder: "rgb",
      dataType: "uint8",
      scaleMode: "stretch",
      pixelLayout: "interleaved",
    }),
  ]);
  return { pipeline: new Ap10kPosePipeline(detector, pose), resizer };
}
