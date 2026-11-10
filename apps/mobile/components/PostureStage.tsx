import { useMemo, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { CameraView } from "expo-camera";
import { Camera, type CameraFrameOutput } from "react-native-vision-camera";
import type { PostureFrameResult } from "@unbundle/inference";
import { StateLabel } from "@unbundle/ui";
import { PoseOverlay } from "./PoseOverlay";
import { color, font, space, radius, lineHeight } from "../theme";

interface PostureStageProps {
  frame: PostureFrameResult | null;
  showCamera: boolean;
  /** Present when this build reads a real skeleton from camera frames. */
  liveOutput?: CameraFrameOutput | null;
  compact?: boolean;
}

export function PostureStage({
  frame,
  showCamera,
  liveOutput,
  compact = false,
}: PostureStageProps) {
  const [width, setWidth] = useState(0);
  const live = Boolean(liveOutput) && frame?.reading.keypointSource !== "preview";
  const preview = !live;
  const liveCamera = showCamera && live ? liveOutput : null;
  const outputs = useMemo(() => (liveCamera ? [liveCamera] : []), [liveCamera]);
  let height = 200;
  if (compact) height = 150;
  else if (liveCamera) height = 260;

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Body posture</Text>
      {showCamera && preview ? (
        <View style={styles.camera}>
          <CameraView style={StyleSheet.absoluteFill} facing="back" />
        </View>
      ) : null}
      <View
        style={[styles.stage, { height }]}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {liveCamera ? (
          <Camera
            style={StyleSheet.absoluteFill}
            device="back"
            isActive
            outputs={outputs}
            resizeMode="cover"
          />
        ) : null}
        {frame ? (
          <PoseOverlay
            segments={frame.segments}
            keypoints={frame.pose.keypoints}
            width={width}
            height={height}
            aspect={live ? frame.pose.aspect : undefined}
          />
        ) : null}
      </View>
      {frame ? (
        <>
          <StateLabel
            state={frame.reading.primaryEstimate.likelyState}
            confidence={frame.reading.primaryEstimate.confidence}
          />
          <Text style={styles.evidence}>{frame.reading.evidence[0]}</Text>
        </>
      ) : (
        <Text style={styles.evidence}>Looking for your dog. Keep the whole body in frame.</Text>
      )}
      <Text style={styles.caption}>
        {preview
          ? "Example skeleton. Pose weights are not bundled on this build, so these lines are not this dog. The label is what the on-device model emits for this posture."
          : "Lines follow the skeleton estimated on this phone. This suggests a behavioral state from body posture. It is not a diagnosis."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: space.sm,
    marginBottom: space.lg,
  },
  title: {
    ...font.label,
    color: color.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  camera: {
    height: 120,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: color.surfaceMuted,
  },
  stage: {
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: color.surfaceMuted,
    borderWidth: 1,
    borderColor: color.borderDefault,
  },
  evidence: {
    ...font.bodySmall,
    color: color.textSecondary,
    lineHeight: lineHeight.normal,
  },
  caption: {
    ...font.caption,
    color: color.textMuted,
    lineHeight: lineHeight.tight,
  },
});
