import type { OnnxRuntime, OnnxSession } from "../onnx.js";
import { distressCrouch, playBow, standingAlert, standingAttention } from "./fixtures.js";
import {
  interpretPoses,
  POSTURE_WINDOW,
  type KeypointSource,
  type PostureReading,
} from "./interpret.js";
import {
  POSE_INPUT_NAME,
  POSE_OUTPUT_NAME,
  poseFromModelOutput,
  letterboxToPoseInput,
} from "./preprocess.js";
import { emptyPose, skeletonSegments, type DogPose, type SkeletonSegment } from "./skeleton.js";

export interface VideoFrame {
  width: number;
  height: number;
  timestampMs: number;
  /** Row-major RGB bytes, length `width * height * 3`. Omitted when the estimator ignores pixels. */
  rgb?: Uint8Array;
}

export interface PoseEstimator {
  readonly source: KeypointSource;
  /** Keypoint model name recorded in `modelVersion`, e.g. `apple-vision-animal-pose`. */
  readonly keypointModel?: string;
  estimate(frame: VideoFrame): Promise<DogPose>;
  reset(): void;
}

export interface PostureFrameResult {
  pose: DogPose;
  segments: SkeletonSegment[];
  reading: PostureReading;
}

const PREVIEW_BLOCK = POSTURE_WINDOW;

/** Cycles canonical skeletons so the overlay and the geometry head can run before weights ship. */
export class PreviewPoseEstimator implements PoseEstimator {
  readonly source = "preview" as const;
  private step = 0;

  async estimate(frame: VideoFrame): Promise<DogPose> {
    const pose = previewPoseAt(this.step, frame.timestampMs);
    this.step += 1;
    return pose;
  }

  reset(): void {
    this.step = 0;
  }
}

export function previewPoseAt(step: number, timestampMs: number): DogPose {
  const block = Math.floor(step / PREVIEW_BLOCK) % 4;
  const phase = step % PREVIEW_BLOCK;
  if (block === 0) return standingAlert(timestampMs);
  if (block === 1) return standingAttention(timestampMs, phase);
  if (block === 2) return playBow(timestampMs);
  return distressCrouch(timestampMs);
}

/**
 * Marks poses produced outside this package, such as a camera frame plugin
 * that hands finished skeletons to `OnDevicePostureSession.ingestPose`.
 */
export class ExternalPoseSource implements PoseEstimator {
  readonly source = "estimator" as const;

  constructor(readonly keypointModel: string) {}

  async estimate(frame: VideoFrame): Promise<DogPose> {
    return emptyPose(frame.timestampMs);
  }

  reset(): void {}
}

export class OnnxPoseEstimator implements PoseEstimator {
  readonly source = "estimator" as const;
  private session: OnnxSession | null = null;
  private loading: Promise<void> | null = null;

  constructor(
    private readonly runtime: OnnxRuntime,
    private readonly modelPath: string,
  ) {}

  async estimate(frame: VideoFrame): Promise<DogPose> {
    if (!frame.rgb) return emptyPose(frame.timestampMs);
    await this.load();
    const session = this.session;
    if (!session) return emptyPose(frame.timestampMs);

    const packed = letterboxToPoseInput(frame.rgb, frame.width, frame.height);
    try {
      const outputs = await session.run({ [POSE_INPUT_NAME]: packed.tensor });
      const raw = outputs[POSE_OUTPUT_NAME];
      if (!raw) return emptyPose(frame.timestampMs);
      return poseFromModelOutput(raw, packed, frame);
    } catch {
      return emptyPose(frame.timestampMs);
    }
  }

  reset(): void {
    // The loaded session stays warm across frames in one capture.
  }

  async release(): Promise<void> {
    this.session?.release();
    this.session = null;
    this.loading = null;
  }

  private load(): Promise<void> {
    if (this.session) return Promise.resolve();
    if (!this.loading) {
      this.loading = this.runtime.createSession(this.modelPath).then((session) => {
        this.session = session;
      });
    }
    return this.loading;
  }
}

export function createPoseEstimator(options?: {
  runtime?: OnnxRuntime;
  modelPath?: string;
}): PoseEstimator {
  if (options?.runtime && options.modelPath) {
    return new OnnxPoseEstimator(options.runtime, options.modelPath);
  }
  return new PreviewPoseEstimator();
}

/** Runs pose, then the posture head, on each captured frame. */
export class OnDevicePostureSession {
  private poses: DogPose[] = [];

  constructor(readonly estimator: PoseEstimator) {}

  get source(): KeypointSource {
    return this.estimator.source;
  }

  reset(): void {
    this.poses = [];
    this.estimator.reset();
  }

  async ingest(frame: VideoFrame): Promise<PostureFrameResult> {
    const pose = await this.estimator.estimate(frame);
    return this.ingestPose(pose);
  }

  ingestPose(pose: DogPose): PostureFrameResult {
    this.poses.push(pose);
    if (this.poses.length > POSTURE_WINDOW) this.poses.shift();
    return {
      pose,
      segments: skeletonSegments(pose),
      reading: interpretPoses(this.poses, this.estimator.source, this.estimator.keypointModel),
    };
  }
}
