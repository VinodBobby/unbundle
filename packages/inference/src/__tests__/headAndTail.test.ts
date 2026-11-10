import { describe, expect, it } from "vitest";
import { playBow, standingAlert } from "../posture/fixtures.js";
import { featuresFromPose } from "../posture/geometry.js";
import { interpretPoses } from "../posture/interpret.js";
import type { DogKeypointName, DogPose } from "../posture/skeleton.js";
import { poseFromAppleObservations } from "../posture/sources/apple.js";

function edit(
  pose: DogPose,
  points: Partial<Record<DogKeypointName, readonly [number, number] | null>>,
): DogPose {
  return {
    ...pose,
    keypoints: pose.keypoints.map((kp) => {
      const next = points[kp.name];
      if (next === undefined) return kp;
      if (next === null) return { ...kp, confidence: 0 };
      return { ...kp, x: next[0], y: next[1], confidence: 0.92 };
    }),
  };
}

describe("ears from base to tip", () => {
  it("reads pricked ears tilted toward the nose as forward", () => {
    expect(featuresFromPose(standingAlert(0)).earSet).toBe("forward");
  });

  it("reads a drop ear hanging down as neutral, not flattened", () => {
    const pose = edit(standingAlert(0), {
      left_ear_base: [0.71, 0.29],
      left_ear_tip: [0.72, 0.4],
      right_ear_tip: null,
      right_ear_base: null,
    });
    expect(featuresFromPose(pose).earSet).toBe("neutral");
  });

  it("reads an ear pinned back along the skull as flattened", () => {
    const pose = edit(standingAlert(0), {
      left_ear_base: [0.71, 0.29],
      left_ear_tip: [0.62, 0.3],
      right_ear_tip: null,
      right_ear_base: null,
    });
    expect(featuresFromPose(pose).earSet).toBe("flattened");
  });

  it("reads an ear swept partly back as back", () => {
    const pose = edit(standingAlert(0), {
      left_ear_base: [0.71, 0.29],
      left_ear_tip: [0.68, 0.22],
      right_ear_tip: null,
      right_ear_base: null,
    });
    expect(featuresFromPose(pose).earSet).toBe("back");
  });

  it("falls back to the ear tip alone when the base is not visible", () => {
    const pose = edit(standingAlert(0), { left_ear_base: null, right_ear_base: null });
    expect(featuresFromPose(pose).earSet).toBe("forward");
  });
});

describe("tail midpoint", () => {
  it("reads carriage from the midpoint when the tip is hidden", () => {
    const pose = edit(playBow(0), { tail_mid: [0.335, 0.195], tail_tip: null });
    const features = featuresFromPose(pose);
    expect(features.tailCarriage).toBe("high");
    expect(features.tailOffset).toBeCloseTo(featuresFromPose(playBow(0)).tailOffset ?? NaN, 1);
  });

  it("prefers the tip when both are visible", () => {
    const pose = edit(standingAlert(0), { tail_mid: [0.18, 0.6] });
    expect(featuresFromPose(pose).tailCarriage).toBe("level");
  });
});

describe("mouth and tongue", () => {
  it("reads a close chin as a closed mouth", () => {
    const reading = interpretPoses([standingAlert(0)], "estimator");
    expect(reading.features.mouth).toBe("closed");
    expect(reading.cues.map((c) => c.cue)).toContain("mouth closed");
  });

  it("reads a visible tongue as tongue out and words it cautiously", () => {
    const reading = interpretPoses([playBow(0)], "estimator");
    expect(reading.features.mouth).toBe("tongue-out");
    expect(reading.cues.map((c) => c.cue)).toContain("tongue out");
    expect(reading.evidence.join(" ")).toMatch(/heat or effort/);
    expect(reading.primaryEstimate.likelyState).toBe("play");
  });

  it("reads a wide jaw gap without a tongue as open", () => {
    const pose = edit(playBow(0), { tongue_tip: null });
    expect(featuresFromPose(pose).mouth).toBe("open");
  });

  it("stays unknown without a chin or tongue", () => {
    const pose = edit(standingAlert(0), { chin: null });
    expect(featuresFromPose(pose).mouth).toBe("unknown");
  });

  it("only nudges a state the body already shows", () => {
    const closed = interpretPoses(
      [edit(playBow(0), { tongue_tip: null, chin: null })],
      "estimator",
    );
    const open = interpretPoses([playBow(0)], "estimator");
    expect(open.primaryEstimate.confidence).toBeGreaterThan(closed.primaryEstimate.confidence);
    const noBody = edit(standingAlert(0), { left_ear_tip: null, right_ear_tip: null });
    const withTongue = edit(noBody, { tongue_tip: [0.83, 0.42] });
    expect(interpretPoses([withTongue], "estimator").primaryEstimate.likelyState).toBe(
      interpretPoses([noBody], "estimator").primaryEstimate.likelyState,
    );
  });
});

describe("Apple Vision ear base and tail midpoint", () => {
  it("fills ear bases from EarBottom and the tail midpoint from tailMiddle", () => {
    const joints = [
      { name: "nose", x: 0.84, y: 0.34, confidence: 0.9 },
      { name: "neck", x: 0.62, y: 0.38, confidence: 0.9 },
      { name: "leftEarTop", x: 0.74, y: 0.22, confidence: 0.9 },
      { name: "leftEarBottom", x: 0.71, y: 0.29, confidence: 0.9 },
      { name: "tailTop", x: 0.28, y: 0.42, confidence: 0.9 },
      { name: "tailMiddle", x: 0.18, y: 0.41, confidence: 0.9 },
      { name: "tailBottom", x: 0.08, y: 0.4, confidence: 0.9 },
      { name: "leftBackElbow", x: 0.32, y: 0.64, confidence: 0.9 },
    ];
    const pose = poseFromAppleObservations([{ confidence: 0.9, joints }], {
      timestampMs: 0,
      aspect: 1,
    });
    const at = (name: DogKeypointName) => pose.keypoints.find((kp) => kp.name === name);
    expect(at("left_ear_base")).toMatchObject({ x: 0.71, y: 0.29 });
    expect(at("tail_mid")).toMatchObject({ x: 0.18, y: 0.41 });
    expect(at("chin")?.confidence).toBe(0);
    expect(at("tongue_tip")?.confidence).toBe(0);
    expect(featuresFromPose(pose).earSet).toBe("forward");
  });
});
