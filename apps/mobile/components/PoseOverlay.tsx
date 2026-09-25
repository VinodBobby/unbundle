import { View, StyleSheet } from "react-native";
import type { DogKeypoint, SkeletonSegment } from "@unbundle/inference";
import { KEYPOINT_CONFIDENCE_MIN } from "@unbundle/inference";
import { color } from "../theme";

interface PoseOverlayProps {
  segments: readonly SkeletonSegment[];
  keypoints: readonly DogKeypoint[];
  width: number;
  height: number;
}

export function PoseOverlay({ segments, keypoints, width, height }: PoseOverlayProps) {
  if (width <= 0 || height <= 0) return null;

  return (
    <View style={[styles.overlay, { width, height }]} pointerEvents="none">
      {segments.map((segment) => (
        <Bone
          key={`${segment.from}-${segment.to}`}
          segment={segment}
          width={width}
          height={height}
        />
      ))}
      {keypoints.map((kp) => {
        if (kp.confidence < KEYPOINT_CONFIDENCE_MIN) return null;
        return (
          <View
            key={kp.name}
            style={[
              styles.joint,
              {
                left: kp.x * width - 4,
                top: kp.y * height - 4,
                backgroundColor: kp.confidence >= 0.7 ? color.primary : color.primaryMuted,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

function Bone({
  segment,
  width,
  height,
}: {
  segment: SkeletonSegment;
  width: number;
  height: number;
}) {
  const x1 = segment.x1 * width;
  const y1 = segment.y1 * height;
  const x2 = segment.x2 * width;
  const y2 = segment.y2 * height;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const thickness = 3;

  return (
    <View
      style={{
        position: "absolute",
        left: (x1 + x2) / 2 - length / 2,
        top: (y1 + y2) / 2 - thickness / 2,
        width: length,
        height: thickness,
        borderRadius: thickness / 2,
        backgroundColor: segment.confidence >= 0.7 ? color.primary : color.primaryMuted,
        transform: [{ rotate: `${angle}deg` }],
      }}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  joint: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
