# ADR-005: Live dog pose from camera frames

## Status

Accepted. Steps 1 and 2 of the plan below are implemented; both still need a run on a physical device.

## Context

ADR-004 defined a 22-point dog skeleton (17 points at first; ear bases, tail midpoint, chin and tongue tip were appended) and a geometry head that reads tail, ears, stance and head height from it. Until now the skeleton came from canned example poses.

A survey of ready-made models found:

- Apple Vision `VNDetectAnimalBodyPoseRequest` (iOS 17+) returns 25 dog and cat joints, including three per ear and three along the tail. It ships with the OS, runs on the Neural Engine, and has no weights to license.
- Android has no equivalent. No dog pose weights were found that are both clear for commercial use and include ear tips and a tail tip. RTMPose-m trained on AP-10K is the most usable prototype, but its checkpoint terms are still an open question in open-mmlab/mmpose#3276, and AP-10K has no ear tips or tail tip.

`expo-camera` shows a preview but does not hand frames to JavaScript, so live pose needs a frame source.

## Decision

### Frame source

Use VisionCamera v5 `useFrameOutput` while a session is recording.

| Setting                           | Value  | Why                                                                        |
| --------------------------------- | ------ | -------------------------------------------------------------------------- |
| `pixelFormat`                     | `yuv`  | Camera-native; Vision and the GPU resizer both take it                     |
| `enablePhysicalBufferRotation`    | `true` | Frames arrive upright, so neither platform depends on orientation metadata |
| `enablePreviewSizedOutputBuffers` | `true` | Pose needs no more than preview resolution                                 |
| `dropFramesWhileBusy`             | `true` | Plus a worklet throttle of one frame per 120 ms, about 8 poses a second    |

The camera view is mounted only while recording. Frames, crops and keypoints stay in memory on the phone and are dropped when the session ends. Nothing new is uploaded or sent to analytics.

Packages pinned in `apps/mobile`: `react-native-vision-camera` 5.2.4, `react-native-vision-camera-worklets` 5.2.4, `react-native-vision-camera-resizer` 5.2.4, `react-native-nitro-modules` 0.37.2, `react-native-nitro-image` 0.15.2, `react-native-fast-tflite` 3.0.1, and `react-native-worklets` 0.8.3. Worklets is held at 0.8.3 because Expo SDK 55's `expo-modules-core` declares `^0.7.4 || ^0.8.0`. The VisionCamera worklets plugin is built against 0.9.1, but it only uses `AsyncQueue`, `scheduleOnRuntime`, `createSynchronizable` and `scheduleOnUI`, which are identical in 0.8.3.

These packages need a development build, not Expo Go. `expo-build-properties` raises Android `minSdkVersion` to 26 because the resizer and TFLite runtime require Android 8.0.

### Step 1: iOS, Apple Vision

`@unbundle/native-dog-ml` is a Nitro frame plugin, iOS only (`react-native.config.js` sets Android to `null`). `DogPoseDetector.detect(frame)` runs `VNDetectAnimalBodyPoseRequest` synchronously on the frame thread. It returns every recognized joint as camelCase name, x, y and confidence, in the upright frame with a top-left origin. Below iOS 17, `isSupported` is false and the app falls back to the example skeleton.

`poseFromAppleObservations` in `@unbundle/inference` maps the joints onto the contract:

| Contract            | Apple joint                                                                 |
| ------------------- | --------------------------------------------------------------------------- |
| nose                | `nose`                                                                      |
| ear tips            | `leftEarTop`, `rightEarTop`                                                 |
| ear bases           | `leftEarBottom`, `rightEarBottom`                                           |
| withers             | `neck`                                                                      |
| elbows, front paws  | `*FrontElbow`, `*FrontPaw`                                                  |
| stifle, hock        | `*BackElbow` / `*BackKnee`, whichever is nearer the tail base is the stifle |
| hind paws           | `*BackPaw`                                                                  |
| tail base, tail tip | `tailTop` / `tailBottom`, whichever is nearer the hind legs is the base     |
| tail midpoint       | `tailMiddle`                                                                |
| chin, tongue tip    | none; Vision has no mouth joints                                            |
| loin                | midpoint of withers and tail base                                           |

Apple does not document which tail end `tailTop` is, or which hind joint is the stifle. The adapter resolves both from geometry instead of trusting the names. Instance count only includes observations with confidence of at least 0.3.

Live readings carry `modelVersion` `posture-geometry-v1+apple-vision-animal-pose`.

### Step 2: Android prototype, behind a flag

Enabled only when all of these hold:

- `EXPO_PUBLIC_ANDROID_POSE_PROTOTYPE=1`. Set in the `development` and `preview` EAS profiles, never in `production`.
- `EXPO_PUBLIC_POSE_RTMPOSE_URL` points at an internally hosted copy of `rtmpose-m_ap10k_256_float16.tflite`. No default exists, so the weights are never bundled into a store build.
- The device supports the Vulkan resizer.

Without all three, Android keeps the example skeleton.

Pipeline (`Ap10kPosePipeline`), every step in TypeScript except the two model calls:

1. The GPU resizer stretches the upright frame to 512x512 RGB uint8 inside the worklet. The buffer is copied to the JS thread.
2. Nearest-neighbor downsample to 320x320, then EfficientDet-Lite0 (TensorFlow Task Library build, Apache-2.0, with built-in post-processing). Outputs are read in order: boxes, classes, scores, count. Boxes of COCO class 17 (dog) with a score of at least 0.35 are kept. The count of kept boxes feeds the multiple-dogs flag.
3. The best box is padded by 1.25 into a square in real pixels, then cropped and resampled to 256x256. It is normalized with the RTMPose AP-10K mean and standard deviation in RGB order. Pixels outside the frame are black.
4. RTMPose-m AP-10K (TFLite float16, NHWC). The two SimCC heads are decoded by argmax divided by 2; confidence is the weaker axis maximum, clamped to 1. Points are mapped back to the frame.
5. `poseFromAp10k` fills the contract. On side-view dogs the model's "shoulder" lands mid-foreleg, "hip" at the stifle and "knee" at the hock, so those are what the adapter uses. AP-10K has no ear tips or tail tip.

Readings carry `modelVersion` `posture-geometry-v1+efficientdet-lite0+rtmpose-m-ap10k`.

`ml/posture/export_android_models.py` downloads both sources with pinned SHA-256s: the official OpenMMLab ONNX and the TF Task Library detector. It fixes the shapes, simplifies the graph, and converts with onnx2tf. It fails unless every TFLite keypoint argmax matches ONNX. `ml/posture/verify_android_pipeline.py` runs the TypeScript pipeline and a NumPy reference on photos with the same TFLite files and compares the keypoints.

### Which sources fill the head and tail points

| Point         | Apple Vision (iOS) | RTMPose AP-10K (Android prototype) | Dog-Pose 24 (step 3 candidate) |
| ------------- | ------------------ | ---------------------------------- | ------------------------------ |
| Ear tips      | yes                | no                                 | yes                            |
| Ear bases     | yes                | no                                 | yes                            |
| Tail base     | yes                | yes                                | yes                            |
| Tail midpoint | yes                | no                                 | no                             |
| Tail tip      | yes                | no                                 | yes                            |
| Chin          | no                 | no                                 | yes                            |
| Tongue tip    | no                 | no                                 | no                             |

No surveyed model outputs a tongue point, so `mouth` stays unknown on live frames until a model is trained on labeled tongue tips. The contract slot exists now so labeling can start. A chin from a step 3 model gives open versus closed mouth without a tongue point.

### Shared changes in the posture head

- `DogPose.aspect` carries width over height of the upright frame. Geometry rescales x before measuring angles and lengths, so portrait frames read the same as square ones.
- The spine frame now keeps "down" pointing down for left-facing dogs. Before this, tail carriage, ear set and head height were mirrored for any dog facing left. The fixtures all faced right; a left-facing test photo exposed it.
- `PoseOverlay` maps points with the same cover fit as the preview, so the lines sit on the dog.
- `ExternalPoseSource` marks skeletons pushed from a frame plugin as `estimator` keypoints, so they are merged into the session result. Example skeletons still are not.

## Verification

Done on Linux, without a phone:

- 57 unit tests in `@unbundle/inference`: adapters, ear direction from base to tip (including hanging drop ears), the tail midpoint fallback, mouth and tongue readings, tail and hind-leg reordering, orientation mapping (pixels and points agree for all four orientations), cover projection, aspect-corrected geometry, left-facing mirrors of every fixture, crop and normalization, SimCC decode, detector parsing, and the pipeline with fake models.
- `pnpm typecheck` and `pnpm lint` across the workspace, including the app hooks against the real VisionCamera, worklets and Nitro type definitions.
- Nitrogen generated the iOS bindings for `DogPoseDetector`. Expo autolinking resolves `@unbundle/native-dog-ml` on iOS only and `react-native-fast-tflite` on Android only.
- The RTMPose TFLite conversion matches ONNX on every keypoint argmax: max difference 1.7e-6 at float32 and 9e-4 at float16.
- On two openly licensed side-view photos, a golden retriever (CC BY 2.0) and a border collie (CC BY-SA 3.0), the detector found a dog at 0.74 and 0.87. The skeleton landed on the body, and the TypeScript pipeline matched the NumPy reference to within 6e-8. Both dogs read as standing with the head raised. The state stays `uncertain` (0.39) because ears and tail are unknown on AP-10K.

Not yet done:

- Swift compile and an on-device run of `HybridDogPoseDetector`. No macOS toolchain was available.
- Apple Vision confidence calibration. The posture head multiplies by mean keypoint confidence, so typical Vision scores may hold most readings below 0.4 until step 4.
- Android on-device run: resizer output orientation, frame timing, and model download over the internal URL.

## Plan

| Step | Work                                                                        | State                                                                                                                                                                                                                           |
| ---- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | iOS live skeleton through Apple Vision and VisionCamera v5                  | Code in place. Device run needed: confirm the overlay sits on the dog, the tail and stifle resolve, and frame time stays under about 30 ms on iPhone 12 or newer                                                                |
| 2    | Android prototype behind the flag: EfficientDet-Lite0 plus RTMPose-m AP-10K | Code and model export in place, verified on photos. Needs the TFLite file hosted internally, the URL set in EAS, and a run on a Vulkan-capable Android 8+ phone                                                                 |
| 3    | Android production decision                                                 | Open. Options: Ultralytics Enterprise License with YOLO26n-pose trained on Dog-Pose (24 points, includes ears and tail; image rights still to clear), or RTMPose-s / Lite-HRNet (Apache-2.0) trained on clips we hold rights to |
| 4    | Calibration                                                                 | Open. Collect consented, labeled owner clips in the 22-point contract, including chin and tongue tip. Tune thresholds and a confidence scale per keypoint source (Apple, AP-10K) before posture cues influence results          |

## Risks

- The detector is a general COCO model. In a direct 320 resize it labeled the golden retriever "bear"; through the 512-to-320 path it labeled it "dog". Fluffy or partly hidden dogs may be missed until a dog-specific detector replaces it.
- Tail motion only counts frames since the dog was last lost or seen with another dog, so a different animal's tail cannot read as this dog's wag. A single missed detection therefore restarts motion, which needs four continuous frames, about half a second at 8 Hz. Flickery detection will show motion as unknown more often.
- AP-10K has no ears or tail tip, so the Android prototype can only report stance and head height. Most Android readings will be `uncertain`. That is acceptable under the 0.4 rule, but it is weak evidence.
- Android `minSdkVersion` 26 drops Android 7 devices.
- `react-native-worklets` 0.8.3 is below the version VisionCamera's worklets plugin was built against. The shared surface is identical today, but a VisionCamera upgrade must recheck it.
- Anything that changes the frame source or adds models needs privacy review, per `docs/privacy/data-handling.md`. This change keeps everything on the phone.
