import { DOG_KEYPOINTS, emptyPose, type DogPose } from "./skeleton.js";

/** Square input of the on-device pose network. */
export const POSE_INPUT_SIZE = 192;
export const POSE_INPUT_NAME = "image";
export const POSE_OUTPUT_NAME = "keypoints";

export interface LetterboxMap {
  tensor: Float32Array;
  scale: number;
  padX: number;
  padY: number;
  inputSize: number;
}

/**
 * Letterbox RGB uint8 into a NCHW float32 tensor in 0..1.
 * Padding is 114/255. Sampling is nearest-neighbor so the mapping stays exact.
 */
export function letterboxToPoseInput(rgb: Uint8Array, width: number, height: number): LetterboxMap {
  const inputSize = POSE_INPUT_SIZE;
  const scale = Math.min(inputSize / width, inputSize / height);
  const newW = Math.max(1, Math.round(width * scale));
  const newH = Math.max(1, Math.round(height * scale));
  const padX = Math.floor((inputSize - newW) / 2);
  const padY = Math.floor((inputSize - newH) / 2);
  const plane = inputSize * inputSize;
  const tensor = new Float32Array(3 * plane);
  tensor.fill(114 / 255);

  for (let y = 0; y < newH; y++) {
    const srcY = Math.min(height - 1, Math.floor(y / scale));
    for (let x = 0; x < newW; x++) {
      const srcX = Math.min(width - 1, Math.floor(x / scale));
      const src = (srcY * width + srcX) * 3;
      const dst = (y + padY) * inputSize + (x + padX);
      const r = rgb[src] ?? 0;
      const g = rgb[src + 1] ?? 0;
      const b = rgb[src + 2] ?? 0;
      tensor[dst] = r / 255;
      tensor[plane + dst] = g / 255;
      tensor[2 * plane + dst] = b / 255;
    }
  }

  return { tensor, scale, padX, padY, inputSize };
}

export function modelPointToImage(
  x: number,
  y: number,
  map: Pick<LetterboxMap, "scale" | "padX" | "padY" | "inputSize">,
  imageWidth: number,
  imageHeight: number,
): { x: number; y: number } {
  const px = (x * map.inputSize - map.padX) / map.scale;
  const py = (y * map.inputSize - map.padY) / map.scale;
  return {
    x: clamp01(px / imageWidth),
    y: clamp01(py / imageHeight),
  };
}

/**
 * Decode the pose network output `[1, 17, 3]` in input-square coordinates
 * back into image-normalized keypoints. Order matches `DOG_KEYPOINTS`.
 */
export function poseFromModelOutput(
  raw: ArrayLike<number>,
  map: Pick<LetterboxMap, "scale" | "padX" | "padY" | "inputSize">,
  frame: { width: number; height: number; timestampMs: number },
): DogPose {
  if (raw.length < DOG_KEYPOINTS.length * 3) return emptyPose(frame.timestampMs);

  const keypoints = DOG_KEYPOINTS.map((name, index) => {
    const base = index * 3;
    const point = modelPointToImage(
      raw[base] ?? 0,
      raw[base + 1] ?? 0,
      map,
      frame.width,
      frame.height,
    );
    return {
      name,
      x: point.x,
      y: point.y,
      confidence: clamp01(raw[base + 2] ?? 0),
    };
  });

  const withers = keypoints.find((kp) => kp.name === "withers");
  const tail = keypoints.find((kp) => kp.name === "tail_base");
  const visible = (withers?.confidence ?? 0) >= 0.35 && (tail?.confidence ?? 0) >= 0.35;

  return {
    keypoints,
    instanceCount: visible ? 1 : 0,
    timestampMs: frame.timestampMs,
  };
}

function clamp01(value: number): number {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}
