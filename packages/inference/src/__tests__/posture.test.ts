import { AnalysisResultSchema, DISCLAIMER_TEXT } from "@unbundle/domain";
import { describe, expect, it } from "vitest";
import type { OnnxRuntime } from "../onnx.js";
import {
  discomfortCrouch,
  distressCrouch,
  frustrationStance,
  playBow,
  standingAlert,
  standingAttention,
} from "../posture/fixtures.js";
import { featuresFromPose } from "../posture/geometry.js";
import { analysisFromPosture, applyPostureEvidence, POSTURE_WINDOW } from "../posture/interpret.js";
import { letterboxToPoseInput, modelPointToImage, POSE_INPUT_SIZE } from "../posture/preprocess.js";
import {
  OnDevicePostureSession,
  OnnxPoseEstimator,
  PreviewPoseEstimator,
} from "../posture/session.js";
import { DOG_BONES, DOG_KEYPOINTS, emptyPose, skeletonSegments } from "../posture/skeleton.js";
import { createMockAnalysisResult } from "../stub.js";

const SESSION_ID = "11111111-1111-4111-8111-111111111111";

function session(): OnDevicePostureSession {
  return new OnDevicePostureSession({
    source: "estimator",
    async estimate(frame) {
      return standingAlert(frame.timestampMs);
    },
    reset() {},
  });
}

function read(poses: ReturnType<typeof standingAlert>[]) {
  const runner = session();
  let frame = runner.ingestPose(poses[0]!);
  for (const pose of poses.slice(1)) frame = runner.ingestPose(pose);
  return frame.reading;
}

describe("posture geometry", () => {
  it.each([
    ["standing alert", standingAlert(0)],
    ["play bow", playBow(0)],
    ["frustration", frustrationStance(0)],
    ["distress crouch", distressCrouch(0)],
    ["discomfort crouch", discomfortCrouch(0)],
  ])("reads a left-facing %s the same as a right-facing one", (_name, pose) => {
    const mirrored = {
      ...pose,
      keypoints: pose.keypoints.map((kp) => ({ ...kp, x: kp.confidence > 0 ? 1 - kp.x : kp.x })),
    };
    const right = featuresFromPose(pose);
    const left = featuresFromPose(mirrored);
    expect(left).toMatchObject({
      body: right.body,
      earSet: right.earSet,
      tailCarriage: right.tailCarriage,
      weight: right.weight,
    });
    expect(left.tailOffset).toBeCloseTo(right.tailOffset ?? NaN, 6);
  });

  it("reads a standing alert skeleton as alert", () => {
    const reading = read([standingAlert(0)]);
    expect(reading.features).toMatchObject({
      body: "standing",
      earSet: "forward",
      tailCarriage: "level",
      dogVisible: true,
    });
    expect(reading.primaryEstimate.likelyState).toBe("alert");
    expect(reading.primaryEstimate.valence).toBe("neutral");
    expect(reading.overallConfidence).toBeGreaterThanOrEqual(0.4);
    expect(reading.insufficientSignalFlags).toEqual([]);
  });

  it("reads a play bow as play", () => {
    const reading = read([playBow(0)]);
    expect(reading.features.body).toBe("play-bow");
    expect(reading.features.tailCarriage).toBe("high");
    expect(reading.primaryEstimate).toMatchObject({
      likelyState: "play",
      valence: "positive",
      arousal: "high",
    });
    expect(reading.cues.map((cue) => cue.cue)).toContain("play bow");
  });

  it("reads a wagging standing dog as attention-seeking", () => {
    const poses = Array.from({ length: POSTURE_WINDOW }, (_, i) => standingAttention(i * 100, i));
    const reading = read(poses);
    expect(reading.tailMotion === "slow" || reading.tailMotion === "rapid").toBe(true);
    expect(reading.primaryEstimate.likelyState).toBe("attention-seeking");
    expect(reading.primaryEstimate.valence).toBe("positive");
  });

  it("reads a lowered head and low tail as frustration", () => {
    const reading = read([frustrationStance(0)]);
    expect(reading.features).toMatchObject({
      body: "standing",
      earSet: "back",
      tailCarriage: "low",
      weight: "forward",
    });
    expect(reading.primaryEstimate).toMatchObject({
      likelyState: "frustration",
      valence: "negative",
    });
  });

  it("reads a tucked crouch as distress", () => {
    const reading = read([distressCrouch(0)]);
    expect(reading.features).toMatchObject({
      body: "crouched",
      earSet: "flattened",
      tailCarriage: "tucked",
    });
    expect(reading.primaryEstimate).toMatchObject({
      likelyState: "distress",
      valence: "negative",
      arousal: "high",
    });
    expect(reading.suggestedNextStep).toMatch(/behaviorist/i);
  });

  it("reads a low crouch as discomfort", () => {
    const reading = read([discomfortCrouch(0)]);
    expect(reading.features).toMatchObject({
      body: "crouched",
      tailCarriage: "low",
      earSet: "back",
    });
    expect(reading.primaryEstimate).toMatchObject({
      likelyState: "discomfort",
      valence: "negative",
    });
  });

  it("does not present a definitive state below 0.4 confidence", () => {
    const faint = standingAlert(0);
    faint.keypoints.forEach((kp) => {
      kp.confidence = 0.5;
    });
    const reading = read([faint]);
    expect(reading.overallConfidence).toBeLessThan(0.4);
    expect(reading.primaryEstimate.likelyState).toBe("uncertain");
    expect(reading.primaryEstimate.confidence).toBeLessThan(0.4);
    expect(reading.insufficientSignalFlags).toContain("low-overall-confidence");
  });

  it("flags a frame with no visible dog", () => {
    const pose = standingAlert(0);
    pose.keypoints.forEach((kp) => {
      kp.confidence = 0.1;
    });
    const reading = read([pose]);
    expect(reading.features.dogVisible).toBe(false);
    expect(reading.primaryEstimate.likelyState).toBe("uncertain");
    expect(reading.insufficientSignalFlags).toContain("no-dog-detected");
    expect(reading.evidence[0]).toMatch(/uncertain/);
  });

  it("flags more than one dog and stays uncertain", () => {
    const pose = standingAlert(0);
    pose.instanceCount = 2;
    const reading = read([pose]);
    expect(reading.primaryEstimate.likelyState).toBe("uncertain");
    expect(reading.overallConfidence).toBeLessThan(0.4);
    expect(reading.insufficientSignalFlags).toContain("multiple-dogs-detected");
  });

  it("drops tail motion from frames that had several dogs", () => {
    const crowded = Array.from({ length: 4 }, (_, i) => {
      const pose = standingAttention(i * 100, i);
      pose.instanceCount = 2;
      return pose;
    });
    const wagging = read(crowded.map((pose) => ({ ...pose, instanceCount: 1 })));
    expect(wagging.tailMotion === "slow" || wagging.tailMotion === "rapid").toBe(true);

    const alone = [400, 500, 600].map((t) => standingAlert(t));
    const afterCrowd = read([...crowded, ...alone]);
    expect(afterCrowd.tailMotion).toBe("unknown");
    expect(afterCrowd.primaryEstimate.likelyState).not.toBe("attention-seeking");

    const settled = read([...crowded, ...alone, standingAlert(700)]);
    expect(settled.tailMotion).toBe("still");
    expect(settled.primaryEstimate.likelyState).toBe("alert");
  });

  it("restarts tail motion when the dog is lost between frames", () => {
    const still = [0, 100, 200].map((t) => standingAlert(t));
    const otherDog = standingAlert(400);
    otherDog.keypoints.forEach((kp) => {
      if (kp.name === "tail_tip") kp.y = 0.62;
    });
    expect(read([...still, otherDog]).tailMotion).toBe("rapid");

    const afterEmpty = read([...still, emptyPose(300), otherDog]);
    expect(afterEmpty.tailMotion).toBe("unknown");
    expect(afterEmpty.cues.map((c) => c.cue)).not.toContain("tail moving rapidly");

    const hidden = standingAlert(300);
    hidden.keypoints.forEach((kp) => {
      if (kp.name === "withers") kp.confidence = 0.1;
    });
    expect(hidden.instanceCount).toBe(1);
    expect(read([...still, hidden, otherDog]).tailMotion).toBe("unknown");

    const regained = read([
      ...still,
      emptyPose(300),
      otherDog,
      ...[500, 600, 700].map((t) => {
        const pose = standingAlert(t);
        pose.keypoints.forEach((kp) => {
          if (kp.name === "tail_tip") kp.y = 0.62;
        });
        return pose;
      }),
    ]);
    expect(regained.tailMotion).toBe("still");
  });

  it("does not attribute one animal's cues to the session when several dogs are in frame", () => {
    const pose = playBow(0);
    pose.instanceCount = 2;
    const reading = read([pose]);
    expect(reading.cues).toEqual([]);
    expect(reading.alternativeEstimates).toEqual([]);
    expect(reading.evidence).toEqual([
      "More than one dog may be in frame, so the posture estimate is uncertain",
    ]);

    const audio = createMockAnalysisResult(SESSION_ID);
    const merged = applyPostureEvidence(audio, reading);
    expect(merged.bodyLanguageCues).toEqual(audio.bodyLanguageCues);
    expect(merged.insufficientSignalFlags).toContain("multiple-dogs-detected");
  });

  it("draws a segment for every visible bone", () => {
    const segments = skeletonSegments(standingAlert(0));
    // The alert fixture has every point except the tongue tip.
    expect(segments).toHaveLength(DOG_BONES.length - 1);
    expect(segments.some((s) => s.to === "tongue_tip")).toBe(false);
    expect(segments.some((s) => s.from === "left_ear_base" && s.to === "left_ear_tip")).toBe(true);
    const back = segments.find((segment) => segment.from === "withers" && segment.to === "loin");
    expect(back).toMatchObject({ x1: 0.62, y1: 0.38, x2: 0.45, y2: 0.4 });
  });

  it("drops a bone when an endpoint is not visible", () => {
    const pose = standingAlert(0);
    const tail = pose.keypoints.find((kp) => kp.name === "tail_tip");
    expect(tail).toBeDefined();
    tail!.confidence = 0.1;
    const segments = skeletonSegments(pose);
    expect(segments.some((segment) => segment.to === "tail_tip")).toBe(false);
    expect(segments.length).toBe(DOG_BONES.length - 2);
  });

  it("bridges ear and tail lines when the middle point is missing", () => {
    const pose = standingAlert(0);
    for (const kp of pose.keypoints) {
      if (kp.name === "left_ear_base" || kp.name === "tail_mid") kp.confidence = 0;
    }
    const segments = skeletonSegments(pose);
    expect(segments.some((s) => s.from === "nose" && s.to === "left_ear_tip")).toBe(true);
    expect(segments.some((s) => s.from === "tail_base" && s.to === "tail_tip")).toBe(true);
    expect(segments.some((s) => s.from === "nose" && s.to === "right_ear_tip")).toBe(false);
  });

  it("builds an analysis result that includes the disclaimer", () => {
    const reading = read([playBow(10)]);
    const result = analysisFromPosture(SESSION_ID, reading);
    expect(result.disclaimer).toBe(DISCLAIMER_TEXT);
    expect(result.modelVersion).toBe("posture-geometry-v1");
    expect(result.vocalizations).toEqual([]);
    expect(AnalysisResultSchema.parse(result)).toMatchObject({
      primaryEstimate: { likelyState: "play" },
    });
  });

  it("keeps audio as the primary estimate and appends estimator cues", () => {
    const audio = createMockAnalysisResult(SESSION_ID);
    const reading = read([playBow(0)]);
    const merged = applyPostureEvidence(audio, reading);
    expect(merged.primaryEstimate).toEqual(audio.primaryEstimate);
    expect(merged.bodyLanguageCues.map((cue) => cue.cue)).toEqual(
      expect.arrayContaining(["play bow", ...audio.bodyLanguageCues.map((cue) => cue.cue)]),
    );
    expect(merged.modelVersion).toContain("posture-geometry-v1");
    expect(AnalysisResultSchema.parse(merged).disclaimer).toBe(DISCLAIMER_TEXT);
  });

  it("keeps a weak posture reading from contradicting the audio overall confidence", () => {
    const audio = { ...createMockAnalysisResult(SESSION_ID), insufficientSignalFlags: [] };
    const faint = standingAlert(0);
    faint.keypoints.forEach((kp) => {
      kp.confidence = 0.5;
    });
    const reading = read([faint]);
    expect(reading.insufficientSignalFlags).toContain("low-overall-confidence");

    const merged = applyPostureEvidence(audio, reading);
    expect(merged.overallConfidence).toBe(audio.overallConfidence);
    expect(merged.primaryEstimate).toEqual(audio.primaryEstimate);
    expect(merged.insufficientSignalFlags).not.toContain("low-overall-confidence");
  });

  it("does not mix preview skeletons into a session result", () => {
    const audio = createMockAnalysisResult(SESSION_ID);
    const preview = new OnDevicePostureSession(new PreviewPoseEstimator());
    const frame = preview.ingestPose(playBow(0));
    expect(frame.reading.keypointSource).toBe("preview");
    expect(applyPostureEvidence(audio, frame.reading)).toEqual(audio);
  });
});

describe("pose network contract", () => {
  it("lists 22 keypoints in detector order, with the additions last", () => {
    expect(DOG_KEYPOINTS).toEqual([
      "nose",
      "left_ear_tip",
      "right_ear_tip",
      "withers",
      "left_elbow",
      "right_elbow",
      "left_front_paw",
      "right_front_paw",
      "loin",
      "tail_base",
      "tail_tip",
      "left_stifle",
      "right_stifle",
      "left_hock",
      "right_hock",
      "left_hind_paw",
      "right_hind_paw",
      "left_ear_base",
      "right_ear_base",
      "tail_mid",
      "chin",
      "tongue_tip",
    ]);
  });

  it("maps a letterboxed center keypoint back to the image center", () => {
    const width = 100;
    const height = 50;
    const rgb = new Uint8Array(width * height * 3);
    const map = letterboxToPoseInput(rgb, width, height);
    expect(map.tensor.length).toBe(3 * POSE_INPUT_SIZE * POSE_INPUT_SIZE);
    expect(map.padY).toBeGreaterThan(0);
    expect(map.padX).toBe(0);
    const center = modelPointToImage(0.5, 0.5, map, width, height);
    expect(center.x).toBeCloseTo(0.5, 5);
    expect(center.y).toBeCloseTo(0.5, 5);
  });

  it("decodes an ONNX keypoint tensor through the estimator", async () => {
    const runtime: OnnxRuntime = {
      async createSession() {
        return {
          async run(feeds) {
            expect(feeds.image).toBeInstanceOf(Float32Array);
            const raw = new Float32Array(DOG_KEYPOINTS.length * 3);
            const withers = DOG_KEYPOINTS.indexOf("withers") * 3;
            const tail = DOG_KEYPOINTS.indexOf("tail_base") * 3;
            raw[withers] = 0.5;
            raw[withers + 1] = 0.5;
            raw[withers + 2] = 0.95;
            raw[tail] = 0.2;
            raw[tail + 1] = 0.5;
            raw[tail + 2] = 0.9;
            return { keypoints: raw };
          },
          release() {},
        };
      },
    };
    const estimator = new OnnxPoseEstimator(runtime, "pose.onnx");
    const width = 100;
    const height = 50;
    const pose = await estimator.estimate({
      width,
      height,
      timestampMs: 12,
      rgb: new Uint8Array(width * height * 3),
    });
    expect(pose.instanceCount).toBe(1);
    const decodedWithers = pose.keypoints.find((kp) => kp.name === "withers");
    expect(decodedWithers?.confidence).toBeCloseTo(0.95, 5);
    const withers = pose.keypoints.find((kp) => kp.name === "withers");
    expect(withers?.x).toBeCloseTo(0.5, 5);
    expect(withers?.y).toBeCloseTo(0.5, 5);
    const features = featuresFromPose(pose);
    expect(features.dogVisible).toBe(true);
  });
});
