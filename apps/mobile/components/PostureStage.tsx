import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { CameraView } from "expo-camera";
import type { PostureFrameResult } from "@unbundle/inference";
import { StateLabel } from "@unbundle/ui";
import { PoseOverlay } from "./PoseOverlay";
import { color, font, space, radius, lineHeight } from "../theme";

interface PostureStageProps {
  frame: PostureFrameResult;
  showCamera: boolean;
  compact?: boolean;
}

export function PostureStage({ frame, showCamera, compact = false }: PostureStageProps) {
  const [width, setWidth] = useState(0);
  const preview = frame.reading.keypointSource === "preview";
  const trackLive = showCamera && !preview;
  let height = 200;
  if (compact) height = 150;
  else if (trackLive) height = 220;
  const { primaryEstimate } = frame.reading;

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
        {trackLive ? <CameraView style={StyleSheet.absoluteFill} facing="back" /> : null}
        <PoseOverlay
          segments={frame.segments}
          keypoints={frame.pose.keypoints}
          width={width}
          height={height}
        />
      </View>
      <StateLabel state={primaryEstimate.likelyState} confidence={primaryEstimate.confidence} />
      <Text style={styles.evidence}>{frame.reading.evidence[0]}</Text>
      <Text style={styles.caption}>
        {preview
          ? "Example skeleton. Pose weights are not bundled on this build, so these lines are not this dog. The label is what the on-device model emits for this posture."
          : "Lines follow the estimated skeleton. This suggests a behavioral state from body posture. It is not a diagnosis."}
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
