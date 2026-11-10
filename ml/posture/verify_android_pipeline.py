"""Check the TypeScript Android pipeline against a NumPy reference on real photos.

Both sides run the same TFLite files. The reference re-implements the steps in
packages/inference/src/posture/android: 512x512 nearest stretch, 320 detector input,
dog box with 1.25 padding, 256x256 RGB crop normalized with ImageNet statistics,
SimCC argmax / 2.

Usage:
  python ml/posture/verify_android_pipeline.py --models ml/posture/build photo1.jpg photo2.jpg
Writes <photo>_pose.jpg next to each photo with the box and AP-10K skeleton drawn.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from ai_edge_litert.interpreter import Interpreter
from PIL import Image, ImageDraw

REPO = Path(__file__).resolve().parents[2]
SOURCE = 512
DETECTOR = 320
CROP = 256
DOG = 17
MEAN = np.array([123.675, 116.28, 103.53], dtype=np.float32)
STD = np.array([58.395, 57.12, 57.375], dtype=np.float32)
# AP-10K index pairs drawn on the debug image.
BONES = [
    (2, 3),
    (3, 4),
    (3, 5),
    (5, 6),
    (6, 7),
    (3, 8),
    (8, 9),
    (9, 10),
    (4, 11),
    (11, 12),
    (12, 13),
    (4, 14),
    (14, 15),
    (15, 16),
]
# AP-10K index for each contract keypoint the TS adapter fills.
CONTRACT = {
    "nose": 2,
    "withers": 3,
    "left_elbow": 5,
    "right_elbow": 8,
    "left_front_paw": 7,
    "right_front_paw": 10,
    "tail_base": 4,
    "left_stifle": 11,
    "right_stifle": 14,
    "left_hock": 12,
    "right_hock": 15,
    "left_hind_paw": 13,
    "right_hind_paw": 16,
}


def run(interpreter: Interpreter, x: np.ndarray) -> list[np.ndarray]:
    interpreter.set_tensor(interpreter.get_input_details()[0]["index"], x)
    interpreter.invoke()
    return [interpreter.get_tensor(o["index"]) for o in interpreter.get_output_details()]


def reference(image: Image.Image, models: Path):
    aspect = image.width / image.height
    rgb = np.asarray(image.resize((SOURCE, SOURCE), Image.NEAREST), dtype=np.uint8)
    idx = np.minimum(SOURCE - 1, ((np.arange(DETECTOR) + 0.5) * SOURCE / DETECTOR).astype(int))
    detector = Interpreter(model_path=str(models / "efficientdet_lite0_detection.tflite"))
    detector.allocate_tensors()
    boxes, classes, scores, count = run(detector, rgb[np.ix_(idx, idx)][None])
    dogs = [
        i for i in range(int(count[0])) if int(round(classes[0, i])) == DOG and scores[0, i] >= 0.35
    ]
    if not dogs:
        return rgb, aspect, None, None
    best = max(dogs, key=lambda i: scores[0, i])
    ymin, xmin, ymax, xmax = np.clip(boxes[0, best], 0, 1)
    bw, bh = xmax - xmin, ymax - ymin
    width = 1.25 * max(bw, bh / aspect)
    region = (xmin + bw / 2, ymin + bh / 2, width, width * aspect)

    ys = region[1] - region[3] / 2 + (np.arange(CROP) + 0.5) / CROP * region[3]
    xs = region[0] - region[2] / 2 + (np.arange(CROP) + 0.5) / CROP * region[2]
    sy, sx = np.floor(ys * SOURCE).astype(int), np.floor(xs * SOURCE).astype(int)
    tile = np.zeros((CROP, CROP, 3), dtype=np.float32)
    vy, vx = (sy >= 0) & (sy < SOURCE), (sx >= 0) & (sx < SOURCE)
    tile[np.ix_(vy, vx)] = rgb[np.ix_(sy[vy], sx[vx])]
    pose = Interpreter(model_path=str(models / "rtmpose-m_ap10k_256_float16.tflite"))
    pose.allocate_tensors()
    simcc_x, simcc_y = (o[0] for o in run(pose, ((tile - MEAN) / STD)[None]))

    points = []
    for k in range(17):
        px, py = simcc_x[k].argmax() / 2, simcc_y[k].argmax() / 2
        conf = float(min(simcc_x[k].max(), simcc_y[k].max()))
        points.append(
            (
                region[0] - region[2] / 2 + px / CROP * region[2],
                region[1] - region[3] / 2 + py / CROP * region[3],
                min(1.0, max(0.0, conf)),
            )
        )
    return rgb, aspect, (xmin, ymin, xmax, ymax), points


def typescript(rgb: np.ndarray, aspect: float, models: Path) -> dict:
    with tempfile.NamedTemporaryFile(suffix=".rgb") as handle:
        rgb.tofile(handle.name)
        result = subprocess.run(
            [
                "pnpm",
                "--silent",
                "--filter",
                "@unbundle/inference",
                "exec",
                "tsx",
                "scripts/verifyRealModels.ts",
                "--models",
                str(models.resolve()),
                "--rgb",
                handle.name,
                "--size",
                str(SOURCE),
                "--aspect",
                str(aspect),
                "--python",
                sys.executable,
            ],
            cwd=REPO,
            check=True,
            capture_output=True,
            text=True,
        )
    return json.loads(result.stdout.strip().splitlines()[-1])


def draw(image: Image.Image, box, points, path: Path) -> None:
    canvas = image.copy()
    pen = ImageDraw.Draw(canvas)
    w, h = canvas.size
    pen.rectangle([box[0] * w, box[1] * h, box[2] * w, box[3] * h], outline=(255, 200, 0), width=2)
    for a, b in BONES:
        if points[a][2] > 0.3 and points[b][2] > 0.3:
            pen.line(
                [points[a][0] * w, points[a][1] * h, points[b][0] * w, points[b][1] * h],
                fill=(72, 163, 152),
                width=4,
            )
    for x, y, c in points:
        if c > 0.3:
            pen.ellipse(
                [x * w - 5, y * h - 5, x * w + 5, y * h + 5],
                fill=(255, 255, 255),
                outline=(20, 20, 20),
            )
    canvas.save(path)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--models", type=Path, default=Path(__file__).parent / "build")
    parser.add_argument("photos", nargs="+", type=Path)
    args = parser.parse_args()

    failed = False
    for photo in args.photos:
        image = Image.open(photo).convert("RGB")
        rgb, aspect, box, points = reference(image, args.models)
        ts = typescript(rgb, aspect, args.models)
        if points is None:
            ok = ts["instanceCount"] == 0
            print(f"{photo.name}: no dog in reference, TS instanceCount={ts['instanceCount']}")
        else:
            worst = 0.0
            for name, index in CONTRACT.items():
                tx, ty, _ = ts["keypoints"][name]
                worst = max(worst, abs(tx - points[index][0]), abs(ty - points[index][1]))
            ok = worst < 2e-3
            draw(image, box, points, photo.with_name(f"{photo.stem}_pose.jpg"))
            print(
                f"{photo.name}: max keypoint difference {worst:.2e}; "
                f"TS reads {ts['features']['body']}, weight {ts['features']['weight']}, "
                f"state {ts['estimate']['likelyState']} ({ts['estimate']['confidence']:.2f})"
            )
        failed = failed or not ok
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
