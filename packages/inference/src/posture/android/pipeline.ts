import { emptyPose, type DogPose } from "../skeleton.js";
import { AP10K_KEYPOINTS, poseFromAp10k } from "../sources/ap10k.js";
import {
  cropPointToImage,
  cropToPoseTensor,
  downsampleSquareRgb,
  layoutFromShape,
  squareCropRegion,
  POSE_CROP_SIZE,
} from "./crop.js";
import { DETECTOR_INPUT_SIZE, dogBoxes, readDetectorOutputs, type DogBox } from "./detector.js";
import { decodeSimcc } from "./simcc.js";
import { exactBuffer, findTensor, type TensorModel } from "./tensors.js";

export const AP10K_PIPELINE_LABEL = "efficientdet-lite0+rtmpose-m-ap10k";

export interface SquareRgbFrame {
  /** Upright image stretched to `size` x `size`, interleaved RGB. */
  rgb: Uint8Array;
  size: number;
  /** Width over height of the upright image before stretching. */
  aspect: number;
  timestampMs: number;
}

export interface Ap10kEstimate {
  pose: DogPose;
  box: DogBox | null;
}

/**
 * Android prototype: EfficientDet-Lite0 finds the dog, RTMPose-m AP-10K places
 * keypoints in a padded square crop, and the result maps onto the 17-point contract.
 */
export class Ap10kPosePipeline {
  constructor(
    private readonly detector: TensorModel,
    private readonly poseModel: TensorModel,
  ) {}

  async estimate(frame: SquareRgbFrame): Promise<Ap10kEstimate> {
    const none: Ap10kEstimate = {
      pose: { ...emptyPose(frame.timestampMs), aspect: frame.aspect },
      box: null,
    };

    const detectorRgb = downsampleSquareRgb(frame.rgb, frame.size, DETECTOR_INPUT_SIZE);
    const detectorInput = this.detectorInput(detectorRgb);
    const detected = await this.detector.run([detectorInput]);
    const dogs = dogBoxes(readDetectorOutputs(detected, this.detector.outputs));
    const best = dogs[0];
    if (!best) return none;

    const region = squareCropRegion(best, frame.aspect);
    const inputShape = this.poseModel.inputs[0]?.shape ?? [1, POSE_CROP_SIZE, POSE_CROP_SIZE, 3];
    const tensor = cropToPoseTensor(frame.rgb, frame.size, region, layoutFromShape(inputShape));
    const outputs = await this.poseModel.run([exactBuffer(tensor)]);

    const xIndex = indexOr(findTensor(this.poseModel.outputs, /simcc_x/i), 0);
    const yIndex = indexOr(findTensor(this.poseModel.outputs, /simcc_y/i), 1);
    const simccX = outputs[xIndex];
    const simccY = outputs[yIndex];
    if (!simccX || !simccY) return none;

    const cropPoints = decodeSimcc(
      new Float32Array(simccX),
      new Float32Array(simccY),
      AP10K_KEYPOINTS.length,
    );
    const imagePoints = cropPoints.map((p) => ({
      ...cropPointToImage(p.x, p.y, region),
      confidence: p.confidence,
    }));
    return {
      pose: poseFromAp10k(imagePoints, {
        timestampMs: frame.timestampMs,
        instanceCount: dogs.length,
        aspect: frame.aspect,
      }),
      box: best,
    };
  }

  private detectorInput(rgb: Uint8Array): ArrayBuffer {
    const type = this.detector.inputs[0]?.dataType;
    if (type === "float32") {
      const floats = new Float32Array(rgb.length);
      for (let i = 0; i < rgb.length; i++) floats[i] = ((rgb[i] ?? 0) - 127.5) / 127.5;
      return exactBuffer(floats);
    }
    return exactBuffer(rgb);
  }
}

function indexOr(index: number, fallback: number): number {
  return index >= 0 ? index : fallback;
}
