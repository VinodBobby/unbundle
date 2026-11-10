import type { DogBox } from "./detector.js";

export const POSE_CROP_SIZE = 256;
/** Same box padding RTMPose uses for its top-down crops. */
export const POSE_BOX_PADDING = 1.25;
/** ImageNet RGB statistics from the RTMPose AP-10K data preprocessor. */
export const RTMPOSE_MEAN = [123.675, 116.28, 103.53] as const;
export const RTMPOSE_STD = [58.395, 57.12, 57.375] as const;

/** A square region of the upright image, in normalized coordinates of each axis. */
export interface CropRegion {
  centerX: number;
  centerY: number;
  /** Fraction of image width. */
  width: number;
  /** Fraction of image height. Equal pixel side to `width` once aspect is applied. */
  height: number;
}

export function squareCropRegion(
  box: DogBox,
  aspect: number,
  padding = POSE_BOX_PADDING,
): CropRegion {
  const safeAspect = aspect > 0 ? aspect : 1;
  const width = padding * Math.max(box.width, box.height / safeAspect);
  return {
    centerX: box.x + box.width / 2,
    centerY: box.y + box.height / 2,
    width,
    height: width * safeAspect,
  };
}

/** Nearest-neighbor resample of a square interleaved RGB buffer. */
export function downsampleSquareRgb(rgb: Uint8Array, size: number, target: number): Uint8Array {
  if (size === target) return rgb;
  const out = new Uint8Array(target * target * 3);
  const ratio = size / target;
  for (let y = 0; y < target; y++) {
    const sy = Math.min(size - 1, Math.floor((y + 0.5) * ratio));
    for (let x = 0; x < target; x++) {
      const sx = Math.min(size - 1, Math.floor((x + 0.5) * ratio));
      const src = (sy * size + sx) * 3;
      const dst = (y * target + x) * 3;
      out[dst] = rgb[src] ?? 0;
      out[dst + 1] = rgb[src + 1] ?? 0;
      out[dst + 2] = rgb[src + 2] ?? 0;
    }
  }
  return out;
}

export type TensorLayout = "nhwc" | "nchw";

export function layoutFromShape(shape: readonly number[]): TensorLayout {
  return shape.length === 4 && shape[1] === 3 && shape[3] !== 3 ? "nchw" : "nhwc";
}

/**
 * Crop the region out of a square interleaved RGB buffer that holds the upright
 * image stretched to `size` x `size`, then normalize for RTMPose.
 * Pixels outside the image are black before normalization, as in an affine warp.
 */
export function cropToPoseTensor(
  rgb: Uint8Array,
  size: number,
  region: CropRegion,
  layout: TensorLayout,
  outSize = POSE_CROP_SIZE,
): Float32Array {
  const plane = outSize * outSize;
  const tensor = new Float32Array(plane * 3);
  const left = region.centerX - region.width / 2;
  const top = region.centerY - region.height / 2;
  const mean0 = RTMPOSE_MEAN[0];
  const mean1 = RTMPOSE_MEAN[1];
  const mean2 = RTMPOSE_MEAN[2];
  const std0 = RTMPOSE_STD[0];
  const std1 = RTMPOSE_STD[1];
  const std2 = RTMPOSE_STD[2];

  for (let y = 0; y < outSize; y++) {
    const ny = top + ((y + 0.5) / outSize) * region.height;
    const sy = Math.floor(ny * size);
    for (let x = 0; x < outSize; x++) {
      const nx = left + ((x + 0.5) / outSize) * region.width;
      const sx = Math.floor(nx * size);
      let r = 0;
      let g = 0;
      let b = 0;
      if (sx >= 0 && sy >= 0 && sx < size && sy < size) {
        const src = (sy * size + sx) * 3;
        r = rgb[src] ?? 0;
        g = rgb[src + 1] ?? 0;
        b = rgb[src + 2] ?? 0;
      }
      const vr = (r - mean0) / std0;
      const vg = (g - mean1) / std1;
      const vb = (b - mean2) / std2;
      const pixel = y * outSize + x;
      if (layout === "nchw") {
        tensor[pixel] = vr;
        tensor[plane + pixel] = vg;
        tensor[2 * plane + pixel] = vb;
      } else {
        const dst = pixel * 3;
        tensor[dst] = vr;
        tensor[dst + 1] = vg;
        tensor[dst + 2] = vb;
      }
    }
  }
  return tensor;
}

export function cropPointToImage(
  x: number,
  y: number,
  region: CropRegion,
  outSize = POSE_CROP_SIZE,
): { x: number; y: number } {
  return {
    x: region.centerX - region.width / 2 + (x / outSize) * region.width,
    y: region.centerY - region.height / 2 + (y / outSize) * region.height,
  };
}
