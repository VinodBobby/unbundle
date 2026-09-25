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
  OnDevicePostureSession,
  OnnxPoseEstimator,
  PreviewPoseEstimator,
  createPoseEstimator,
  previewPoseAt,
} from "./posture/session.js";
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
