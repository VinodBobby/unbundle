# ADR-004: On-device posture from a dog skeleton

## Status

Accepted

## Context

Body posture is supporting evidence for a behavioral-state estimate. Audio stays the primary signal (ADR-003). Video has to add something the owner can see: lines on the dog, then a probable state read from those lines.

The estimate has to run on the phone as frames arrive. Clips are not uploaded for this path. Pose weights are not trained yet, and the product still has to show an uncertain result when the signal is weak.

## Decision

Split the on-device model into two stages that share one skeleton.

1. **Pose network.** A single-dog keypoint detector. Input is a letterboxed RGB frame, `image`, float32 NCHW `[1, 3, 192, 192]` in `0..1`, pad value `114/255`. Output is `keypoints`, float32 `[1, 22, 3]` as `(x, y, confidence)` in that square, keypoint order `DOG_KEYPOINTS`. Target runtime is a bundled ONNX file around a few megabytes (MobileNet-class or Lite-HRNet, int8 when it is trained). The app samples frames while a session is recording and drops a frame if the previous one is still running. One dog. More than one dog is a flag, not a second skeleton.
2. **Posture head.** No learned weights. It turns the skeleton into scale-free features in a spine frame (tail base at the origin, head toward +x), then scores the existing taxonomy. A still photo is enough for stance, ears, and tail carriage. An 8-frame window adds tail motion. The same keypoints are the lines drawn on the preview.

The posture head lives in `packages/inference/src/posture`. That package is the runtime source of truth. `ml/posture` records the tensor contract and the keypoint order for training.

### Skeleton

22 points. The first 17: nose, both ear tips, withers, both elbows, both front paws, loin, tail base, tail tip, both stifles, both hocks, both hind paws. Appended in contract v2 so the first 17 indices are unchanged: both ear bases, tail midpoint, chin, tongue tip.

Lines run nose to each ear base to its ear tip, nose to chin to tongue tip, nose to withers, withers to loin to tail base to tail midpoint to tail tip, and down each leg through elbow, or stifle and hock. A line is drawn only when both ends are at or above confidence `0.35`. When an ear base or the tail midpoint is missing, the line bridges straight to the tip, so sources without those points still show ears and tail.

### Features

Measured on the visible side (the side with the stronger keypoints):

| Feature       | Values                              | How                                                                                                                        |
| ------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Tail carriage | high, level, low, tucked            | Tail tip relative to the leveled spine. With the tip hidden, the tail midpoint at twice its offset                         |
| Tail motion   | still, slow, rapid                  | Spread of tail height over the window. Unknown under 4 frames                                                              |
| Ears          | forward, neutral, back, flattened   | Direction from ear base to ear tip. A drop ear hanging down reads neutral. Without a base, ear tip relative to the withers |
| Body          | standing, play-bow, crouched, lying | Shoulder drop, elbow angle, stifle angle, leg length versus torso                                                          |
| Weight        | forward, centered, back             | Nose height relative to the withers                                                                                        |
| Mouth         | closed, open, tongue-out            | Tongue tip visible, otherwise nose-to-chin gap over torso length (open at 0.16 or more)                                    |

### State mapping

Scores are additive and then scaled by mean keypoint confidence. The labels are the taxonomy in `packages/domain`, not a separate mood set.

| Pattern                                                 | Likely state      | Valence  | Arousal        |
| ------------------------------------------------------- | ----------------- | -------- | -------------- |
| Play bow (hips up, chest down, hind leg extended)       | play              | positive | high           |
| Standing, ears forward, tail level or high, tail moving | attention-seeking | positive | medium or high |
| Standing, ears forward, tail quiet and not low          | alert             | neutral  | medium         |
| Standing, ears back, tail low, head lowered             | frustration       | negative | high           |
| Crouched or lying, tail tucked, ears flattened or back  | distress          | negative | high           |
| Crouched, tail low, ears not forward                    | discomfort        | negative | low            |
| Anything weaker, no dog, or more than one dog           | uncertain         | neutral  | low            |

The mouth only adjusts a pattern the body already shows: an open mouth or a visible tongue adds a little to play and attention-seeking, and a closed mouth adds a little to alert. Panting also comes with heat, effort or stress, so it never selects a state alone, and its evidence line says so.

Confidence below `0.4` is always `uncertain`. Evidence strings use "suggests" and "may indicate". Discomfort and distress are not medical claims. The suggested next step for those two states is to consult a veterinarian or a certified behaviorist. Every full analysis result still carries `DISCLAIMER_TEXT`.

### What the app does with it

While a session is recording, `OnDevicePostureSession` accepts each `VideoFrame` through `pushVideoFrame`. `OnnxPoseEstimator` runs when an ONNX runtime and a model path are both present. Until the weights are bundled, `PreviewPoseEstimator` feeds canonical skeletons so the overlay and the geometry head can be exercised. Preview output is labeled as an example and is not merged into the session's analysis result.

When the estimator saw the dog, posture cues and evidence are appended to the audio result. The audio primary estimate is left as-is.

Live keypoints from camera frames (Apple Vision on iOS, a flagged TFLite prototype on Android) are described in ADR-005.

Camera preview is mounted only while the session is recording, then unmounted. Frames and keypoints are kept in memory for the open session and discarded on cancel. They are not uploaded and they are not analytics properties.

## Consequences

- The lines and the state come from the same keypoints, so the owner can see which posture the estimate used.
- The posture head can ship before a detector is trained. Replacing it later means matching `LikelyState` and the cue strings, or replacing `interpretPoses`.
- Side-view geometry is the supported viewpoint. A front-on dog produces a short torso and should fall through to uncertain rather than a confident state.
- Audio-only sessions still return a result. Posture is absent until a frame arrives.
- Training data for the detector is keypoints, not state labels. State labels stay on the geometry head until a learned head is explicitly evaluated against the taxonomy.
