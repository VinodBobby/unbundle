import { describe, expect, it } from "vitest";
import {
  cropPointToImage,
  cropToPoseTensor,
  downsampleSquareRgb,
  layoutFromShape,
  RTMPOSE_MEAN,
  RTMPOSE_STD,
  squareCropRegion,
} from "../posture/android/crop.js";
import { COCO_DOG_CLASS, dogBoxes, readDetectorOutputs } from "../posture/android/detector.js";
import { AP10K_PIPELINE_LABEL, Ap10kPosePipeline } from "../posture/android/pipeline.js";
import { decodeSimcc } from "../posture/android/simcc.js";
import type { TensorModel } from "../posture/android/tensors.js";
import { standingAlert } from "../posture/fixtures.js";
import {
  bufferPointToUpright,
  coverTransform,
  projectToView,
  rotateSquareRgbToUpright,
  uprightAspect,
  type FrameOrientation,
} from "../posture/frame.js";
import { featuresFromPose } from "../posture/geometry.js";
import { ExternalPoseSource, OnDevicePostureSession } from "../posture/session.js";
import { keypointByName, type DogKeypointName, type DogPose } from "../posture/skeleton.js";
import { AP10K_KEYPOINTS, poseFromAp10k } from "../posture/sources/ap10k.js";
import {
  poseFromAppleObservations,
  type AppleAnimalJoint,
  type AppleAnimalObservation,
} from "../posture/sources/apple.js";

const APPLE_FROM_CONTRACT: Record<string, DogKeypointName> = {
  nose: "nose",
  neck: "withers",
  leftEarTop: "left_ear_tip",
  rightEarTop: "right_ear_tip",
  leftEarBottom: "left_ear_base",
  rightEarBottom: "right_ear_base",
  tailMiddle: "tail_mid",
  leftFrontElbow: "left_elbow",
  rightFrontElbow: "right_elbow",
  leftFrontPaw: "left_front_paw",
  rightFrontPaw: "right_front_paw",
  leftBackElbow: "left_stifle",
  rightBackElbow: "right_stifle",
  leftBackKnee: "left_hock",
  rightBackKnee: "right_hock",
  leftBackPaw: "left_hind_paw",
  rightBackPaw: "right_hind_paw",
  tailTop: "tail_base",
  tailBottom: "tail_tip",
};

function appleObservation(
  pose: DogPose,
  overrides: Partial<Record<string, DogKeypointName>> = {},
  confidence = 0.9,
): AppleAnimalObservation {
  const map = { ...APPLE_FROM_CONTRACT, ...overrides };
  const joints: AppleAnimalJoint[] = [];
  for (const [name, ours] of Object.entries(map)) {
    if (!ours) continue;
    const kp = keypointByName(pose, ours);
    if (!kp) continue;
    joints.push({ name, x: kp.x, y: kp.y, confidence: kp.confidence });
  }
  return { confidence, joints };
}

function point(pose: DogPose, name: DogKeypointName) {
  const kp = keypointByName(pose, name);
  if (!kp) throw new Error(`missing ${name}`);
  return kp;
}

describe("Apple Vision adapter", () => {
  it("maps joints onto the contract and keeps the alert reading", () => {
    const source = standingAlert(40);
    const pose = poseFromAppleObservations([appleObservation(source)], {
      timestampMs: 40,
      aspect: 1,
    });
    expect(pose.instanceCount).toBe(1);
    expect(point(pose, "withers")).toMatchObject({ x: 0.62, y: 0.38 });
    expect(point(pose, "loin").x).toBeCloseTo((0.62 + 0.28) / 2, 5);
    expect(featuresFromPose(pose)).toMatchObject({
      body: "standing",
      earSet: "forward",
      tailCarriage: "level",
    });
  });

  it("finds the tail base and stifle when Apple's names run the other way", () => {
    const source = standingAlert(0);
    const swapped = appleObservation(source, {
      tailTop: "tail_tip",
      tailBottom: "tail_base",
      leftBackElbow: "left_hock",
      leftBackKnee: "left_stifle",
    });
    const pose = poseFromAppleObservations([swapped], { timestampMs: 0, aspect: 1 });
    expect(point(pose, "tail_base")).toMatchObject({ x: 0.28, y: 0.42 });
    expect(point(pose, "tail_tip")).toMatchObject({ x: 0.08, y: 0.4 });
    expect(point(pose, "left_stifle")).toMatchObject({ x: 0.32, y: 0.64 });
    expect(point(pose, "left_hock")).toMatchObject({ x: 0.26, y: 0.76 });
  });

  it("counts a second confident animal and ignores a weak one", () => {
    const source = standingAlert(0);
    const two = poseFromAppleObservations(
      [appleObservation(source, {}, 0.9), appleObservation(source, {}, 0.6)],
      { timestampMs: 0, aspect: 1 },
    );
    expect(two.instanceCount).toBe(2);
    const weak = poseFromAppleObservations(
      [appleObservation(source, {}, 0.9), appleObservation(source, {}, 0.1)],
      { timestampMs: 0, aspect: 1 },
    );
    expect(weak.instanceCount).toBe(1);
  });

  it("returns an empty pose when Vision sees no animal", () => {
    const pose = poseFromAppleObservations([], { timestampMs: 5, aspect: 0.75 });
    expect(pose.instanceCount).toBe(0);
    expect(pose.aspect).toBe(0.75);
    expect(featuresFromPose(pose).dogVisible).toBe(false);
  });
});

describe("AP-10K adapter", () => {
  it("leaves ears and tail tip unknown", () => {
    const source = standingAlert(0);
    const at = (name: DogKeypointName) => {
      const kp = point(source, name);
      return { x: kp.x, y: kp.y, confidence: kp.confidence };
    };
    const missing = { x: 0, y: 0, confidence: 0 };
    const byAp10k: Record<
      (typeof AP10K_KEYPOINTS)[number],
      { x: number; y: number; confidence: number }
    > = {
      left_eye: missing,
      right_eye: missing,
      nose: at("nose"),
      neck: at("withers"),
      root_of_tail: at("tail_base"),
      left_shoulder: at("left_elbow"),
      left_elbow: missing,
      left_front_paw: at("left_front_paw"),
      right_shoulder: at("right_elbow"),
      right_elbow: missing,
      right_front_paw: at("right_front_paw"),
      left_hip: at("left_stifle"),
      left_knee: at("left_hock"),
      left_back_paw: at("left_hind_paw"),
      right_hip: at("right_stifle"),
      right_knee: at("right_hock"),
      right_back_paw: at("right_hind_paw"),
    };
    const pose = poseFromAp10k(
      AP10K_KEYPOINTS.map((name) => byAp10k[name]),
      { timestampMs: 0, instanceCount: 1, aspect: 1 },
    );
    expect(point(pose, "left_ear_tip").confidence).toBe(0);
    expect(point(pose, "tail_tip").confidence).toBe(0);
    expect(point(pose, "left_hock")).toMatchObject({ x: 0.26, y: 0.76 });
    expect(featuresFromPose(pose)).toMatchObject({
      dogVisible: true,
      body: "standing",
      earSet: "unknown",
      tailCarriage: "unknown",
    });
  });
});

describe("frame geometry", () => {
  const orientations: FrameOrientation[] = ["up", "right", "down", "left"];

  it.each(orientations)("rotates pixels the same way it maps points (%s)", (orientation) => {
    const size = 8;
    const rgb = new Uint8Array(size * size * 3);
    const bx = 1;
    const by = 5;
    rgb[(by * size + bx) * 3] = 255;
    const upright = rotateSquareRgbToUpright(rgb, size, orientation);
    let found = -1;
    for (let i = 0; i < size * size; i++) if (upright[i * 3] === 255) found = i;
    const ux = found % size;
    const uy = Math.floor(found / size);
    const mapped = bufferPointToUpright((bx + 0.5) / size, (by + 0.5) / size, orientation);
    expect(mapped.x).toBeCloseTo((ux + 0.5) / size, 5);
    expect(mapped.y).toBeCloseTo((uy + 0.5) / size, 5);
  });

  it("swaps aspect for sideways buffers", () => {
    expect(uprightAspect(1920, 1080, "up")).toBeCloseTo(16 / 9, 5);
    expect(uprightAspect(1920, 1080, "right")).toBeCloseTo(9 / 16, 5);
  });

  it("projects like a cover-fit preview", () => {
    const transform = coverTransform(9 / 16, 300, 200);
    expect(transform.width).toBeCloseTo(300, 5);
    expect(transform.height).toBeCloseTo(300 / (9 / 16), 5);
    const center = projectToView(0.5, 0.5, transform);
    expect(center.x).toBeCloseTo(150, 5);
    expect(center.y).toBeCloseTo(100, 5);
  });

  it("reads the same posture from a portrait frame once aspect is applied", () => {
    const aspect = 9 / 16;
    const square = standingAlert(0);
    const portrait: DogPose = {
      ...square,
      aspect,
      keypoints: square.keypoints.map((kp) => ({ ...kp, x: kp.x / aspect / 2 })),
    };
    const squareFeatures = featuresFromPose({
      ...square,
      keypoints: square.keypoints.map((kp) => ({ ...kp, x: kp.x / 2 })),
    });
    const portraitFeatures = featuresFromPose(portrait);
    expect(portraitFeatures.body).toBe(squareFeatures.body);
    expect(portraitFeatures.earSet).toBe(squareFeatures.earSet);
    expect(portraitFeatures.tailCarriage).toBe(squareFeatures.tailCarriage);
    expect(portraitFeatures.tailOffset).toBeCloseTo(squareFeatures.tailOffset ?? NaN, 5);
  });
});

describe("Android crop and decode", () => {
  it("makes a square crop in real pixels on a portrait frame", () => {
    const aspect = 0.5;
    const region = squareCropRegion(
      { x: 0.2, y: 0.3, width: 0.4, height: 0.1, score: 1 },
      aspect,
      1,
    );
    expect(region.centerX).toBeCloseTo(0.4, 5);
    expect(region.centerY).toBeCloseTo(0.35, 5);
    expect(region.width).toBeCloseTo(0.4, 5);
    expect(region.height * 1).toBeCloseTo(region.width * aspect, 5);
  });

  it("normalizes crop pixels and maps them back", () => {
    const size = 4;
    const rgb = new Uint8Array(size * size * 3).fill(0);
    const px = (1 * size + 2) * 3;
    rgb[px] = 200;
    rgb[px + 1] = 100;
    rgb[px + 2] = 50;
    const region = { centerX: 0.5, centerY: 0.5, width: 1, height: 1 };
    const out = 4;
    const nhwc = cropToPoseTensor(rgb, size, region, "nhwc", out);
    const at = (1 * out + 2) * 3;
    expect(nhwc[at]).toBeCloseTo((200 - RTMPOSE_MEAN[0]) / RTMPOSE_STD[0], 5);
    expect(nhwc[at + 1]).toBeCloseTo((100 - RTMPOSE_MEAN[1]) / RTMPOSE_STD[1], 5);
    expect(nhwc[at + 2]).toBeCloseTo((50 - RTMPOSE_MEAN[2]) / RTMPOSE_STD[2], 5);
    const nchw = cropToPoseTensor(rgb, size, region, "nchw", out);
    expect(nchw[out * out + 1 * out + 2]).toBeCloseTo(nhwc[at + 1] ?? NaN, 5);
    expect(cropPointToImage(2.5, 1.5, region, out)).toEqual({ x: 2.5 / 4, y: 1.5 / 4 });
    expect(layoutFromShape([1, 256, 256, 3])).toBe("nhwc");
    expect(layoutFromShape([1, 3, 256, 256])).toBe("nchw");
  });

  it("pads outside the image with black", () => {
    const size = 2;
    const rgb = new Uint8Array(size * size * 3).fill(255);
    const tensor = cropToPoseTensor(
      rgb,
      size,
      { centerX: 0, centerY: 0, width: 1, height: 1 },
      "nhwc",
      2,
    );
    expect(tensor[0]).toBeCloseTo(-RTMPOSE_MEAN[0] / RTMPOSE_STD[0], 5);
    expect(tensor[(1 * 2 + 1) * 3]).toBeCloseTo((255 - RTMPOSE_MEAN[0]) / RTMPOSE_STD[0], 5);
  });

  it("downsamples by nearest neighbor", () => {
    const rgb = new Uint8Array(4 * 4 * 3);
    for (let i = 0; i < 16; i++) rgb[i * 3] = i;
    const small = downsampleSquareRgb(rgb, 4, 2);
    expect([small[0], small[3], small[6], small[9]]).toEqual([5, 7, 13, 15]);
  });

  it("decodes SimCC peaks with the weaker axis as confidence", () => {
    const k = 2;
    const bins = 8;
    const x = new Float32Array(k * bins);
    const y = new Float32Array(k * bins);
    x[3] = 0.9;
    y[5] = 0.6;
    x[bins + 6] = 0.2;
    y[bins + 1] = 0.7;
    const points = decodeSimcc(x, y, k);
    expect(points[0]).toEqual({ x: 1.5, y: 2.5, confidence: expect.closeTo(0.6, 5) });
    expect(points[1]).toEqual({ x: 3, y: 0.5, confidence: expect.closeTo(0.2, 5) });
  });

  it("reads detector outputs by name and keeps only dogs", () => {
    const boxes = new Float32Array([0.1, 0.2, 0.5, 0.6, 0, 0, 1, 1, 0.2, 0.2, 0.4, 0.4]);
    const classes = new Float32Array([COCO_DOG_CLASS, 0, COCO_DOG_CLASS]);
    const scores = new Float32Array([0.8, 0.95, 0.2]);
    const count = new Float32Array([3]);
    const tensors = [
      { name: "score", shape: [1, 3] },
      { name: "location", shape: [1, 3, 4] },
      { name: "number of detections", shape: [1] },
      { name: "category", shape: [1, 3] },
    ];
    const outputs = readDetectorOutputs(
      [scores.buffer, boxes.buffer, count.buffer, classes.buffer],
      tensors,
    );
    const dogs = dogBoxes(outputs);
    expect(dogs).toHaveLength(1);
    expect(dogs[0]).toMatchObject({
      x: expect.closeTo(0.2, 5),
      y: expect.closeTo(0.1, 5),
      score: expect.closeTo(0.8, 5),
    });
    expect(dogs[0]?.width).toBeCloseTo(0.4, 5);
    expect(dogs[0]?.height).toBeCloseTo(0.4, 5);
  });
});

describe("Android prototype pipeline", () => {
  function fakeModels(options: { dog: boolean }) {
    const detectorCalls: number[] = [];
    const poseCalls: number[] = [];
    const detector: TensorModel = {
      inputs: [{ name: "image", shape: [1, 320, 320, 3], dataType: "uint8" }],
      outputs: [
        { name: "location", shape: [1, 2, 4] },
        { name: "category", shape: [1, 2] },
        { name: "score", shape: [1, 2] },
        { name: "number of detections", shape: [1] },
      ],
      async run([input]) {
        detectorCalls.push(input?.byteLength ?? 0);
        return [
          new Float32Array([0.25, 0.25, 0.75, 0.75, 0, 0, 0, 0]).buffer,
          new Float32Array([options.dog ? COCO_DOG_CLASS : 0, 0]).buffer,
          new Float32Array([0.9, 0]).buffer,
          new Float32Array([1]).buffer,
        ];
      },
    };
    const bins = 512;
    const poseModel: TensorModel = {
      inputs: [{ name: "input", shape: [1, 256, 256, 3], dataType: "float32" }],
      outputs: [
        { name: "simcc_y", shape: [1, 17, bins] },
        { name: "simcc_x", shape: [1, 17, bins] },
      ],
      async run([input]) {
        poseCalls.push(input?.byteLength ?? 0);
        const x = new Float32Array(17 * bins);
        const y = new Float32Array(17 * bins);
        for (let k = 0; k < 17; k++) {
          x[k * bins + 256] = 0.8;
          y[k * bins + 128] = 0.7;
        }
        return [y.buffer, x.buffer];
      },
    };
    return { detector, poseModel, detectorCalls, poseCalls };
  }

  it("finds the dog, crops, and maps keypoints back to the image", async () => {
    const models = fakeModels({ dog: true });
    const pipeline = new Ap10kPosePipeline(models.detector, models.poseModel);
    const size = 512;
    const { pose, box } = await pipeline.estimate({
      rgb: new Uint8Array(size * size * 3),
      size,
      aspect: 1,
      timestampMs: 9,
    });
    expect(models.detectorCalls).toEqual([320 * 320 * 3]);
    expect(models.poseCalls).toEqual([256 * 256 * 3 * 4]);
    expect(box).toMatchObject({ x: 0.25, y: 0.25 });
    expect(pose.instanceCount).toBe(1);
    const withers = point(pose, "withers");
    expect(withers.x).toBeCloseTo(0.5, 5);
    expect(withers.y).toBeCloseTo(0.5 - 0.3125 + 0.25 * 0.625, 5);
    expect(withers.confidence).toBeCloseTo(0.7, 5);
  });

  it("returns no dog when the detector finds none", async () => {
    const models = fakeModels({ dog: false });
    const pipeline = new Ap10kPosePipeline(models.detector, models.poseModel);
    const { pose, box } = await pipeline.estimate({
      rgb: new Uint8Array(320 * 320 * 3),
      size: 320,
      aspect: 0.75,
      timestampMs: 0,
    });
    expect(box).toBeNull();
    expect(pose.instanceCount).toBe(0);
    expect(models.poseCalls).toEqual([]);
  });
});

describe("external pose source", () => {
  it("records the keypoint model in the reading", () => {
    const session = new OnDevicePostureSession(new ExternalPoseSource(AP10K_PIPELINE_LABEL));
    const frame = session.ingestPose(standingAlert(0));
    expect(frame.reading.keypointSource).toBe("estimator");
    expect(frame.reading.modelVersion).toBe(`posture-geometry-v1+${AP10K_PIPELINE_LABEL}`);
  });
});
