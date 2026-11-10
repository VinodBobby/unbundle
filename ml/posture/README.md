# On-device posture model

Runtime implementation: `packages/inference/src/posture`. Decision record: `docs/adr/004-on-device-posture.md`.

The phone runs two stages on each captured frame.

1. Pose network: pixels to 22 keypoints.
2. Posture head: keypoints to a taxonomy state. This stage is geometry, not a second network, so a still frame can be labeled without a mood dataset.

## Pose network contract

|                |                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------ |
| File           | ONNX, opset 17, int8 when exported                                                         |
| Input          | `image` float32 `[1, 3, 192, 192]` NCHW, RGB `0..1`                                        |
| Preprocess     | Letterbox, pad `114/255`, nearest-neighbor in the current runtime                          |
| Output         | `keypoints` float32 `[1, 22, 3]` `(x, y, confidence)` in the 192 square, including padding |
| Keypoint order | `contract.py` `KEYPOINTS`, same list as `DOG_KEYPOINTS`                                    |

Confidence is the detector's per-point score in `0..1`. The runtime treats the dog as missing when `withers` or `tail_base` is below `0.35`, or the torso is shorter than `0.08` of the frame.

Suggested architecture: MobileNetV3-Small or Lite-HRNet, one dog, trained on side-view keypoints. Export with the names above. Do not export a class logit for behavioral state from this network. State is computed from the skeleton so the drawn lines and the estimate stay tied together.

## Posture head

`featuresFromPose` builds tail carriage, ear set, body posture, weight, and mouth in a spine frame. `tailMotionFrom` uses the last 8 frames. `interpretPoses` scores `alert`, `play`, `attention-seeking`, `frustration`, `distress`, `discomfort`, and `uncertain`.

A result below confidence `0.4` is `uncertain`. Copy uses "suggests" and "may indicate". It does not diagnose.

Cue strings the head emits, for anyone labeling video:

- tail carried high, tail level with the back, tail carried low, tail tucked
- tail moving rapidly, tail moving slowly
- ears forward, ears neutral, ears back, ears flattened
- standing posture, play bow, crouched posture, lying posture
- weight shifted forward, head raised
- mouth closed, mouth open, tongue out

## Live keypoint sources

`docs/adr/005-live-dog-pose-capture.md` covers how live frames reach the posture head. iOS uses Apple Vision and needs no model file. The Android prototype uses two TFLite files built here:

```bash
pip install -e "ml[posture-export]"
python ml/posture/export_android_models.py          # writes ml/posture/build/, git-ignored
python ml/posture/verify_android_pipeline.py --models ml/posture/build photo.jpg ...
```

The export pins SHA-256s for the official OpenMMLab RTMPose-m AP-10K ONNX and the TF Task Library EfficientDet-Lite0. It refuses to write a TFLite file whose keypoint argmax differs from ONNX. The verify step runs the TypeScript pipeline and a NumPy reference on the same photos, fails if any contract keypoint differs by 2e-3 or more, and writes `<photo>_pose.jpg` overlays.

Host `rtmpose-m_ap10k_256_float16.tflite` internally and set `EXPO_PUBLIC_POSE_RTMPOSE_URL` for internal EAS builds. Its checkpoint terms are unresolved (open-mmlab/mmpose#3276), so it must not be bundled into a store build.

## Training data

Raw video stays out of git. A manifest row needs the clip id, frame timestamp, and 22 keypoints in the order above. Label the tongue tip only when the tongue shows past the lips, and the chin at the front of the lower jaw. State labels are optional and are not the detector loss.
