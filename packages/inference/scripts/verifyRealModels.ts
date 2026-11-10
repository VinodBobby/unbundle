/**
 * Runs `Ap10kPosePipeline` with real TFLite files through ml/posture/run_tflite.py.
 * Driven by ml/posture/verify_android_pipeline.py; prints one JSON line.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { Ap10kPosePipeline } from "../src/posture/android/pipeline.js";
import type { TensorInfo, TensorModel } from "../src/posture/android/tensors.js";
import { featuresFromPose } from "../src/posture/geometry.js";
import { interpretPoses } from "../src/posture/interpret.js";

const { values } = parseArgs({
  options: {
    models: { type: "string" },
    rgb: { type: "string" },
    size: { type: "string" },
    aspect: { type: "string" },
    python: { type: "string", default: "python3" },
  },
});
if (!values.models || !values.rgb || !values.size || !values.aspect) {
  throw new Error("usage: --models <dir> --rgb <file> --size <n> --aspect <w/h> [--python <bin>]");
}

const runner = join(dirname(fileURLToPath(import.meta.url)), "../../../ml/posture/run_tflite.py");

interface RunResult {
  outputs: string[];
  meta: { inputs: TensorInfo[]; outputs: TensorInfo[] };
}

function invoke(modelPath: string, input: ArrayBuffer): RunResult {
  const raw = execFileSync(values.python ?? "python3", [runner, modelPath], {
    input: Buffer.from(input),
    maxBuffer: 1 << 28,
    stdio: ["pipe", "pipe", "ignore"],
  });
  return JSON.parse(raw.toString()) as RunResult;
}

function tfliteModel(modelPath: string, probeBytes: number): TensorModel {
  const { meta } = invoke(modelPath, new ArrayBuffer(probeBytes));
  return {
    inputs: meta.inputs,
    outputs: meta.outputs,
    async run([input]) {
      if (!input) throw new Error("missing input tensor");
      return invoke(modelPath, input).outputs.map((b64) => {
        const bytes = Buffer.from(b64, "base64");
        return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      });
    },
  };
}

const detector = tfliteModel(
  join(values.models, "efficientdet_lite0_detection.tflite"),
  320 * 320 * 3,
);
const pose = tfliteModel(
  join(values.models, "rtmpose-m_ap10k_256_float16.tflite"),
  256 * 256 * 3 * 4,
);
const pipeline = new Ap10kPosePipeline(detector, pose);

const estimate = await pipeline.estimate({
  rgb: new Uint8Array(readFileSync(values.rgb)),
  size: Number(values.size),
  aspect: Number(values.aspect),
  timestampMs: 0,
});
const reading = interpretPoses([estimate.pose], "estimator");

console.log(
  JSON.stringify({
    box: estimate.box,
    instanceCount: estimate.pose.instanceCount,
    keypoints: Object.fromEntries(
      estimate.pose.keypoints.map((kp) => [kp.name, [kp.x, kp.y, kp.confidence]]),
    ),
    features: featuresFromPose(estimate.pose),
    estimate: reading.primaryEstimate,
  }),
);
