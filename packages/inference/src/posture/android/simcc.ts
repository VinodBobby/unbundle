import type { SourcePoint } from "../sources/common.js";

/** RTMPose predicts each axis at twice the input resolution. */
export const SIMCC_SPLIT_RATIO = 2;

/**
 * Decode RTMPose SimCC heads `[K, W*2]` and `[K, H*2]` into crop-pixel keypoints.
 * Confidence is the weaker of the two axis maxima, as in MMPose `get_simcc_maximum`.
 */
export function decodeSimcc(
  simccX: Float32Array,
  simccY: Float32Array,
  keypointCount: number,
  splitRatio = SIMCC_SPLIT_RATIO,
): SourcePoint[] {
  const binsX = Math.floor(simccX.length / keypointCount);
  const binsY = Math.floor(simccY.length / keypointCount);
  const points: SourcePoint[] = [];
  for (let k = 0; k < keypointCount; k++) {
    const [ix, vx] = argmax(simccX, k * binsX, binsX);
    const [iy, vy] = argmax(simccY, k * binsY, binsY);
    const confidence = Math.min(vx, vy);
    points.push({
      x: ix / splitRatio,
      y: iy / splitRatio,
      confidence: confidence > 0 ? Math.min(1, confidence) : 0,
    });
  }
  return points;
}

function argmax(values: Float32Array, start: number, length: number): [number, number] {
  let best = -Infinity;
  let index = 0;
  for (let i = 0; i < length; i++) {
    const value = values[start + i] ?? -Infinity;
    if (value > best) {
      best = value;
      index = i;
    }
  }
  return [index, best];
}
