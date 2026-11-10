import { DOG_KEYPOINTS, type DogKeypointName, type DogPose } from "./skeleton.js";

export function makePose(
  points: Partial<Record<DogKeypointName, readonly [number, number]>>,
  timestampMs: number,
  confidence = 0.92,
  instanceCount = 1,
): DogPose {
  return {
    timestampMs,
    instanceCount,
    keypoints: DOG_KEYPOINTS.map((name) => {
      const xy = points[name];
      if (!xy) return { name, x: 0, y: 0, confidence: 0 };
      return { name, x: xy[0], y: xy[1], confidence };
    }),
  };
}

/** Standing, ears pricked forward, tail level with the back, mouth closed. */
export function standingAlert(timestampMs = 0): DogPose {
  return makePose(
    {
      nose: [0.84, 0.34],
      chin: [0.82, 0.38],
      left_ear_base: [0.71, 0.29],
      right_ear_base: [0.68, 0.3],
      left_ear_tip: [0.74, 0.22],
      right_ear_tip: [0.7, 0.24],
      tail_mid: [0.18, 0.41],
      withers: [0.62, 0.38],
      left_elbow: [0.58, 0.62],
      right_elbow: [0.6, 0.64],
      left_front_paw: [0.56, 0.86],
      right_front_paw: [0.62, 0.88],
      loin: [0.45, 0.4],
      tail_base: [0.28, 0.42],
      tail_tip: [0.08, 0.4],
      left_stifle: [0.32, 0.64],
      right_stifle: [0.34, 0.66],
      left_hock: [0.26, 0.76],
      right_hock: [0.3, 0.78],
      left_hind_paw: [0.3, 0.9],
      right_hind_paw: [0.34, 0.9],
    },
    timestampMs,
  );
}

/** Same stance as alert, with the tail tip moving so a window reads as a wag. */
export function standingAttention(timestampMs: number, phase: number): DogPose {
  const wave = [0.34, 0.4, 0.48, 0.38, 0.32, 0.44, 0.5, 0.4];
  const tipY = wave[phase % wave.length] ?? 0.4;
  const pose = standingAlert(timestampMs);
  return {
    ...pose,
    keypoints: pose.keypoints.map((kp) => (kp.name === "tail_tip" ? { ...kp, y: tipY } : kp)),
  };
}

/** Front lowered, hips raised, elbows bent, hind legs extended, tail above the back, tongue out. */
export function playBow(timestampMs = 0): DogPose {
  return makePose(
    {
      nose: [0.86, 0.66],
      chin: [0.83, 0.74],
      tongue_tip: [0.84, 0.78],
      left_ear_tip: [0.76, 0.48],
      right_ear_tip: [0.72, 0.5],
      withers: [0.62, 0.58],
      left_elbow: [0.72, 0.7],
      right_elbow: [0.74, 0.72],
      left_front_paw: [0.86, 0.62],
      right_front_paw: [0.88, 0.64],
      loin: [0.48, 0.44],
      tail_base: [0.34, 0.3],
      tail_tip: [0.33, 0.09],
      left_stifle: [0.32, 0.52],
      right_stifle: [0.34, 0.54],
      left_hock: [0.3, 0.7],
      right_hock: [0.32, 0.72],
      left_hind_paw: [0.34, 0.88],
      right_hind_paw: [0.36, 0.9],
    },
    timestampMs,
  );
}

/** Standing, ears back, tail low, head lowered in front of the shoulders. */
export function frustrationStance(timestampMs = 0): DogPose {
  return makePose(
    {
      nose: [0.82, 0.55],
      left_ear_tip: [0.52, 0.36],
      right_ear_tip: [0.5, 0.38],
      withers: [0.62, 0.38],
      left_elbow: [0.58, 0.62],
      right_elbow: [0.6, 0.64],
      left_front_paw: [0.56, 0.86],
      right_front_paw: [0.62, 0.88],
      loin: [0.45, 0.4],
      tail_base: [0.28, 0.42],
      tail_tip: [0.12, 0.62],
      left_stifle: [0.32, 0.64],
      right_stifle: [0.34, 0.66],
      left_hock: [0.26, 0.76],
      right_hock: [0.3, 0.78],
      left_hind_paw: [0.3, 0.9],
      right_hind_paw: [0.34, 0.9],
    },
    timestampMs,
  );
}

/** Crouched, ears flattened, tail tucked toward the belly. */
export function distressCrouch(timestampMs = 0): DogPose {
  return makePose(
    {
      nose: [0.7, 0.66],
      left_ear_tip: [0.5, 0.68],
      right_ear_tip: [0.48, 0.7],
      withers: [0.58, 0.62],
      left_elbow: [0.62, 0.7],
      right_elbow: [0.64, 0.72],
      left_front_paw: [0.52, 0.74],
      right_front_paw: [0.54, 0.76],
      loin: [0.47, 0.63],
      tail_base: [0.36, 0.64],
      tail_tip: [0.48, 0.78],
      left_stifle: [0.42, 0.74],
      right_stifle: [0.44, 0.76],
      left_hock: [0.34, 0.78],
      right_hock: [0.36, 0.8],
      left_hind_paw: [0.4, 0.82],
      right_hind_paw: [0.42, 0.84],
    },
    timestampMs,
  );
}

/** Crouched, ears back, tail hanging low, not tucked. */
export function discomfortCrouch(timestampMs = 0): DogPose {
  return makePose(
    {
      nose: [0.72, 0.64],
      left_ear_tip: [0.48, 0.58],
      right_ear_tip: [0.46, 0.6],
      withers: [0.58, 0.6],
      left_elbow: [0.62, 0.68],
      right_elbow: [0.64, 0.7],
      left_front_paw: [0.52, 0.72],
      right_front_paw: [0.54, 0.74],
      loin: [0.47, 0.61],
      tail_base: [0.36, 0.62],
      tail_tip: [0.16, 0.8],
      left_stifle: [0.42, 0.72],
      right_stifle: [0.44, 0.74],
      left_hock: [0.32, 0.76],
      right_hock: [0.34, 0.78],
      left_hind_paw: [0.38, 0.82],
      right_hind_paw: [0.4, 0.84],
    },
    timestampMs,
  );
}
