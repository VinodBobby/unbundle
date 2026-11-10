"""Build the Android prototype models and check them against the ONNX source.

Outputs, in --out (default ml/posture/build):
  efficientdet_lite0_detection.tflite   dog box detector, 320x320 uint8, with post-processing
  rtmpose-m_ap10k_256_float16.tflite    keypoints, NHWC float32 input, outputs simcc_x then simcc_y

The RTMPose checkpoint's commercial terms are unresolved (open-mmlab/mmpose#3276).
Host the TFLite file internally and point EXPO_PUBLIC_POSE_RTMPOSE_URL at it. Do not bundle it.

Usage:
  pip install -e "ml[posture-export]"
  python ml/posture/export_android_models.py
"""

from __future__ import annotations

import argparse
import hashlib
import io
import os
import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

import numpy as np

DETECTOR_URL = (
    "https://storage.googleapis.com/download.tensorflow.org/models/tflite/task_library/"
    "object_detection/android/lite-model_efficientdet_lite0_detection_metadata_1.tflite"
)
DETECTOR_SHA256 = "2e04c53bfeac0ac2a30c057c7e2a777594ce39baaac35a92f74fb1e8c4fc4e0b"
RTMPOSE_ZIP_URL = (
    "https://download.openmmlab.com/mmpose/v1/projects/rtmposev1/onnx_sdk/"
    "rtmpose-m_simcc-ap10k_pt-aic-coco_210e-256x256-7a041aa1_20230206.zip"
)
RTMPOSE_ONNX_SHA256 = "1cfd1c86e0d9e5d5f95178bcd95ee9a4e8386a624cd3c57519f27ff58cac7f28"
KEYPOINTS = 17
INPUT_SIZE = 256


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "unbundle-ml"})
    with urllib.request.urlopen(request) as response:
        return response.read()


def check_sha(data: bytes, expected: str, label: str) -> None:
    actual = hashlib.sha256(data).hexdigest()
    if actual != expected:
        sys.exit(f"{label}: sha256 {actual} does not match pinned {expected}")


def export_detector(out: Path) -> Path:
    data = fetch(DETECTOR_URL)
    check_sha(data, DETECTOR_SHA256, "detector")
    path = out / "efficientdet_lite0_detection.tflite"
    path.write_bytes(data)
    return path


def static_onnx(work: Path) -> Path:
    import onnx
    import onnxsim

    archive = zipfile.ZipFile(io.BytesIO(fetch(RTMPOSE_ZIP_URL)))
    name = next(n for n in archive.namelist() if n.endswith("end2end.onnx"))
    data = archive.read(name)
    check_sha(data, RTMPOSE_ONNX_SHA256, "rtmpose onnx")
    (work / "rtmpose_source.onnx").write_bytes(data)

    model = onnx.load_from_string(data)
    for value in list(model.graph.input) + list(model.graph.output):
        dims = value.type.tensor_type.shape.dim
        dims[0].ClearField("dim_param")
        dims[0].dim_value = 1
    for value in model.graph.output:
        dims = value.type.tensor_type.shape.dim
        dims[1].ClearField("dim_param")
        dims[1].dim_value = KEYPOINTS
    simplified, ok = onnxsim.simplify(
        model, overwrite_input_shapes={"input": [1, 3, INPUT_SIZE, INPUT_SIZE]}
    )
    if not ok:
        sys.exit("onnxsim could not validate the simplified RTMPose graph")
    path = work / "rtmpose_static.onnx"
    onnx.save(simplified, path)
    return path


def convert(onnx_path: Path, work: Path) -> Path:
    # onnx2tf downloads calibration images for 4D inputs; a local stub keeps it offline.
    np.save(
        work / "calibration_image_sample_data_20x128x128x3_float32.npy",
        np.random.default_rng(0).random((20, 128, 128, 3), dtype=np.float32),
    )
    subprocess.run(
        ["onnx2tf", "-i", str(onnx_path), "-o", str(work / "tf"), "-osd", "-coion", "-n"],
        cwd=work,
        check=True,
    )
    return work / "tf" / f"{onnx_path.stem}_float16.tflite"


def verify(tflite_path: Path, onnx_path: Path) -> None:
    import onnxruntime as ort
    from ai_edge_litert.interpreter import Interpreter

    x = np.random.default_rng(1).standard_normal((1, 3, INPUT_SIZE, INPUT_SIZE), dtype=np.float32)
    ref_x, ref_y = ort.InferenceSession(str(onnx_path)).run(["simcc_x", "simcc_y"], {"input": x})

    interpreter = Interpreter(model_path=str(tflite_path))
    interpreter.allocate_tensors()
    (inp,) = interpreter.get_input_details()
    if list(inp["shape"]) != [1, INPUT_SIZE, INPUT_SIZE, 3]:
        sys.exit(f"unexpected TFLite input shape {inp['shape']}")
    interpreter.set_tensor(inp["index"], np.transpose(x, (0, 2, 3, 1)))
    interpreter.invoke()
    out_x, out_y = [interpreter.get_tensor(o["index"]) for o in interpreter.get_output_details()]

    for label, got, want in (("simcc_x", out_x, ref_x), ("simcc_y", out_y, ref_y)):
        agree = float((got.argmax(-1) == want.argmax(-1)).mean())
        diff = float(np.abs(got - want).max())
        print(f"{label}: argmax agreement {agree:.3f}, max abs diff {diff:.2e}")
        if agree < 1.0 or diff > 5e-3:
            sys.exit(f"{label} does not match ONNX at output position {label[-1]}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path(__file__).parent / "build")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    detector = export_detector(args.out)
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        onnx_path = static_onnx(work)
        tflite = convert(onnx_path, work)
        verify(tflite, work / "rtmpose_source.onnx")
        target = args.out / "rtmpose-m_ap10k_256_float16.tflite"
        target.write_bytes(tflite.read_bytes())

    for path in (detector, target):
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        print(f"{path.name}  {os.path.getsize(path)} bytes  sha256 {digest}")


if __name__ == "__main__":
    main()
