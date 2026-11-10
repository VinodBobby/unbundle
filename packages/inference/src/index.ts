import type { AnalysisResult } from "@unbundle/domain";
import { createMockAnalysisResult } from "./stub.js";

export { createMockAnalysisResult } from "./stub.js";
export { OnnxInferenceProvider } from "./onnx.js";
export type { OnnxRuntime, OnnxSession } from "./onnx.js";

export {
  DOG_BONES,
  DOG_KEYPOINTS,
  KEYPOINT_CONFIDENCE_MIN,
  emptyPose,
  keypointByName,
  skeletonSegments,
} from "./posture/skeleton.js";
export type { DogKeypoint, DogKeypointName, DogPose, SkeletonSegment } from "./posture/skeleton.js";
export { featuresFromPose, tailMotionFrom } from "./posture/geometry.js";
export type {
  BodyPosture,
  EarSet,
  PostureFeatures,
  TailCarriage,
  TailMotion,
  WeightShift,
} from "./posture/geometry.js";
export {
  POSTURE_MODEL_VERSION,
  POSTURE_WINDOW,
  UNCERTAIN_CONFIDENCE,
  analysisFromPosture,
  applyPostureEvidence,
  interpretPoses,
} from "./posture/interpret.js";
export type { KeypointSource, PostureReading } from "./posture/interpret.js";
export {
  POSE_INPUT_NAME,
  POSE_INPUT_SIZE,
  POSE_OUTPUT_NAME,
  letterboxToPoseInput,
  modelPointToImage,
  poseFromModelOutput,
} from "./posture/preprocess.js";
export type { LetterboxMap } from "./posture/preprocess.js";
export {
  ExternalPoseSource,
  OnDevicePostureSession,
  OnnxPoseEstimator,
  PreviewPoseEstimator,
  createPoseEstimator,
  previewPoseAt,
} from "./posture/session.js";
export {
  bufferPointToUpright,
  coverTransform,
  projectToView,
  rotateSquareRgbToUpright,
  uprightAspect,
} from "./posture/frame.js";
export type { CoverTransform, FrameOrientation } from "./posture/frame.js";
export {
  APPLE_ANIMAL_JOINTS,
  APPLE_INSTANCE_CONFIDENCE_MIN,
  poseFromAppleObservations,
} from "./posture/sources/apple.js";
export type {
  AppleAnimalJoint,
  AppleAnimalJointName,
  AppleAnimalObservation,
} from "./posture/sources/apple.js";
export { AP10K_KEYPOINTS, poseFromAp10k } from "./posture/sources/ap10k.js";
export type { SourcePoint } from "./posture/sources/common.js";
export {
  COCO_DOG_CLASS,
  DETECTOR_INPUT_SIZE,
  DOG_SCORE_MIN,
  dogBoxes,
  readDetectorOutputs,
} from "./posture/android/detector.js";
export type { DetectorOutputs, DogBox } from "./posture/android/detector.js";
export {
  POSE_BOX_PADDING,
  POSE_CROP_SIZE,
  RTMPOSE_MEAN,
  RTMPOSE_STD,
  cropPointToImage,
  cropToPoseTensor,
  downsampleSquareRgb,
  layoutFromShape,
  squareCropRegion,
} from "./posture/android/crop.js";
export type { CropRegion, TensorLayout } from "./posture/android/crop.js";
export { SIMCC_SPLIT_RATIO, decodeSimcc } from "./posture/android/simcc.js";
export { AP10K_PIPELINE_LABEL, Ap10kPosePipeline } from "./posture/android/pipeline.js";
export type { Ap10kEstimate, SquareRgbFrame } from "./posture/android/pipeline.js";
export type { TensorInfo, TensorModel } from "./posture/android/tensors.js";
export type { PoseEstimator, PostureFrameResult, VideoFrame } from "./posture/session.js";

export interface InferenceProvider {
  analyze(sessionId: string): Promise<AnalysisResult>;
}

export class MockInferenceProvider implements InferenceProvider {
  async analyze(sessionId: string): Promise<AnalysisResult> {
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200));
    return createMockAnalysisResult(sessionId);
  }
}

export class RemoteInferenceProvider implements InferenceProvider {
  private baseUrl: string;
  private token: string;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.token = token;
  }

  async analyze(sessionId: string): Promise<AnalysisResult> {
    const res = await fetch(`${this.baseUrl}/v1/sessions/${sessionId}/analyze`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(`Analysis request failed: ${res.status}`);
    }

    const json = await res.json();
    return json.data as AnalysisResult;
  }
}
