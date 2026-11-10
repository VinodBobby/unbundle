import { elementCount, findTensor, type TensorInfo } from "./tensors.js";

export const DETECTOR_INPUT_SIZE = 320;
/** "dog" in the COCO label map shipped with MediaPipe EfficientDet-Lite0. */
export const COCO_DOG_CLASS = 17;
export const DOG_SCORE_MIN = 0.35;

/** Normalized box in the upright image. */
export interface DogBox {
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
}

export interface DetectorOutputs {
  /** `[N, 4]` as ymin, xmin, ymax, xmax, normalized. */
  boxes: Float32Array;
  classes: Float32Array;
  scores: Float32Array;
  count: number;
}

/**
 * Pick EfficientDet-Lite0 outputs by name, falling back to the
 * TFLite_Detection_PostProcess order: boxes, classes, scores, count.
 */
export function readDetectorOutputs(
  buffers: readonly ArrayBuffer[],
  tensors: readonly TensorInfo[],
): DetectorOutputs {
  const indexOf = (pattern: RegExp, fallback: number) => {
    const found = findTensor(tensors, pattern);
    return found >= 0 ? found : fallback;
  };
  const boxesIndex = indexOf(/location|box/i, 0);
  const classesIndex = indexOf(/categor|class/i, 1);
  const scoresIndex = indexOf(/score/i, 2);
  const countIndex = indexOf(/number|num_detections|count/i, 3);

  const view = (index: number) => {
    const buffer = buffers[index];
    return buffer ? new Float32Array(buffer) : new Float32Array(0);
  };
  const countView = view(countIndex);
  const scores = view(scoresIndex);
  const capacity = tensors[scoresIndex] ? elementCount(tensors[scoresIndex].shape) : scores.length;
  const count = Math.min(Math.round(countView[0] ?? 0), capacity, scores.length);
  return {
    boxes: view(boxesIndex),
    classes: view(classesIndex),
    scores,
    count,
  };
}

export function dogBoxes(outputs: DetectorOutputs, scoreMin = DOG_SCORE_MIN): DogBox[] {
  const boxes: DogBox[] = [];
  for (let i = 0; i < outputs.count; i++) {
    const score = outputs.scores[i] ?? 0;
    const cls = Math.round(outputs.classes[i] ?? -1);
    if (cls !== COCO_DOG_CLASS || score < scoreMin) continue;
    const ymin = clamp01(outputs.boxes[i * 4] ?? 0);
    const xmin = clamp01(outputs.boxes[i * 4 + 1] ?? 0);
    const ymax = clamp01(outputs.boxes[i * 4 + 2] ?? 0);
    const xmax = clamp01(outputs.boxes[i * 4 + 3] ?? 0);
    if (xmax <= xmin || ymax <= ymin) continue;
    boxes.push({ x: xmin, y: ymin, width: xmax - xmin, height: ymax - ymin, score });
  }
  return boxes.sort((a, b) => b.score - a.score);
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
