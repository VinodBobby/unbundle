# @unbundle/native-dog-ml

VisionCamera v5 frame plugin that runs Apple Vision `VNDetectAnimalBodyPoseRequest` on each frame. iOS 17+ only; Android is excluded in `react-native.config.js`. See `docs/adr/005-live-dog-pose-capture.md`.

```ts
const detector = createDogPoseDetector(); // null on Android and below iOS 17
// inside useFrameOutput's onFrame worklet:
const observations = detector.detect(frame);
```

`detect` returns raw Apple joints. Map them onto the 22-point contract with `poseFromAppleObservations` from `@unbundle/inference`; this package imports no other workspace package.

## Changing the spec

The native bindings in `nitrogen/generated` are generated from `src/specs/DogPoseDetector.nitro.ts`. After editing the spec:

```bash
pnpm --filter @unbundle/native-dog-ml specs
```

Then implement the change in `ios/HybridDogPoseDetector.swift` and rebuild the iOS app.
