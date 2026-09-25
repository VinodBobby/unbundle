# On-device posture model

Runtime implementation: `packages/inference/src/posture`. Decision record: `docs/adr/004-on-device-posture.md`.

The phone runs two stages on each captured frame.

1. Pose network: pixels to 17 keypoints.
2. Posture head: keypoints to a taxonomy state. This stage is geometry, not a second network, so a still frame can be labeled without a mood dataset.

## Pose network contract

|                |                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------ |
| File           | ONNX, opset 17, int8 when exported                                                         |
| Input          | `image` float32 `[1, 3, 192, 192]` NCHW, RGB `0..1`                                        |
| Preprocess     | Letterbox, pad `114/255`, nearest-neighbor in the current runtime                          |
| Output         | `keypoints` float32 `[1, 17, 3]` `(x, y, confidence)` in the 192 square, including padding |
| Keypoint order | `contract.py` `KEYPOINTS`, same list as `DOG_KEYPOINTS`                                    |

Confidence is the detector's per-point score in `0..1`. The runtime treats the dog as missing when `withers` or `tail_base` is below `0.35`, or the torso is shorter than `0.08` of the frame.

Suggested architecture: MobileNetV3-Small or Lite-HRNet, one dog, trained on side-view keypoints. Export with the names above. Do not export a class logit for behavioral state from this network. State is computed from the skeleton so the drawn lines and the estimate stay tied together.

## Posture head

`featuresFromPose` builds tail carriage, ear set, body posture, and weight in a spine frame. `tailMotionFrom` uses the last 8 frames. `interpretPoses` scores `alert`, `play`, `attention-seeking`, `frustration`, `distress`, `discomfort`, and `uncertain`.

A result below confidence `0.4` is `uncertain`. Copy uses "suggests" and "may indicate". It does not diagnose.

Cue strings the head emits, for anyone labeling video:

- tail carried high, tail level with the back, tail carried low, tail tucked
- tail moving rapidly, tail moving slowly
- ears forward, ears neutral, ears back, ears flattened
- standing posture, play bow, crouched posture, lying posture
- weight shifted forward, head raised

## Training data

Raw video stays out of git. A manifest row needs the clip id, frame timestamp, and 17 keypoints in the order above. State labels are optional and are not the detector loss.
