import { View, StyleSheet } from "react-native";
import type { DogKeypoint, SkeletonSegment } from "@unbundle/inference";
import { KEYPOINT_CONFIDENCE_MIN, coverTransform, projectToView } from "@unbundle/inference";
import { color } from "../theme";

interface PoseOverlayProps {
  segments: readonly SkeletonSegment[];
  keypoints: readonly DogKeypoint[];
  width: number;
  height: number;
  /** Upright source aspect. When set, points follow a cover-fit camera preview. */
  aspect?: number;
}

type Project = (x: number, y: number) => { x: number; y: number };

export function PoseOverlay({ segments, keypoints, width, height, aspect }: PoseOverlayProps) {
  if (width <= 0 || height <= 0) return null;

  const transform = aspect && aspect > 0 ? coverTransform(aspect, width, height) : null;
  const project: Project = transform
    ? (x, y) => projectToView(x, y, transform)
    : (x, y) => ({ x: x * width, y: y * height });

  return (
    <View style={[styles.overlay, { width, height }]} pointerEvents="none">
      {segments.map((segment) => (
        <Bone key={`${segment.from}-${segment.to}`} segment={segment} project={project} />
      ))}
      {keypoints.map((kp) => {
        if (kp.confidence < KEYPOINT_CONFIDENCE_MIN) return null;
        const p = project(kp.x, kp.y);
        return (
          <View
            key={kp.name}
            style={[
              styles.joint,
              {
                left: p.x - 4,
                top: p.y - 4,
                backgroundColor: kp.confidence >= 0.7 ? color.primary : color.primaryMuted,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

function Bone({ segment, project }: { segment: SkeletonSegment; project: Project }) {
  const a = project(segment.x1, segment.y1);
  const b = project(segment.x2, segment.y2);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const thickness = 3;

  return (
    <View
      style={{
        position: "absolute",
        left: (a.x + b.x) / 2 - length / 2,
        top: (a.y + b.y) / 2 - thickness / 2,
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
    overflow: "hidden",
  },
  joint: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
