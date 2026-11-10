import { useCallback, useRef } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";
import type { DogPose } from "@unbundle/inference";
import { SessionControls } from "../../components/SessionControls";
import { PostureStage } from "../../components/PostureStage";
import { useAnalysisSession } from "../../hooks/useAnalysisSession";
import { useLiveDogPose } from "../../hooks/useLiveDogPose";
import { AnalysisResultCard } from "../../components/AnalysisResultCard";
import { FeedbackCard } from "../../components/FeedbackCard";
import { SafetyDisclaimer } from "@unbundle/ui";
import { useApp } from "../../context/AppContext";
import { color, font, space, radius, lineHeight } from "../../theme";

export default function SessionScreen() {
  const { isAuthenticated, selectedDog } = useApp();
  const router = useRouter();
  const poseSink = useRef<(pose: DogPose) => void>(() => {});
  const live = useLiveDogPose(useCallback((pose: DogPose) => poseSink.current(pose), []));
  const {
    state,
    start,
    stop,
    cancel,
    elapsedMs,
    result,
    sessionId,
    postureFrame,
    cameraStatus,
    pushLivePose,
  } = useAnalysisSession({ liveKeypointModel: live?.keypointModel ?? null });
  poseSink.current = pushLivePose;
  // A failed analysis shows its error and Retry instead of the last posture frame.
  const showPosture =
    state !== "error" && (postureFrame !== null || (state === "recording" && live !== null));

  if (!isAuthenticated) {
    return (
      <View style={styles.guardContainer}>
        <Text style={styles.guardMessage}>Sign in to start a session</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.push("/auth")}>
          <Text style={styles.primaryButtonText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  if (!selectedDog) {
    return (
      <View style={styles.guardContainer}>
        <Text style={styles.guardMessage}>Add a dog profile before recording</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.push("/(tabs)/profile")}>
          <Text style={styles.primaryButtonText}>Add Dog</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.dogName}>{selectedDog.name}</Text>
        <Text style={styles.stateLabel}>{state}</Text>
      </View>

      <View style={styles.body}>
        {showPosture ? (
          <PostureStage
            frame={postureFrame}
            showCamera={state === "recording" && cameraStatus === "granted"}
            liveOutput={live?.frameOutput ?? null}
            compact={result !== null}
          />
        ) : null}

        {result ? (
          <>
            <AnalysisResultCard result={result} />
            {sessionId && <FeedbackCard sessionId={sessionId} />}
          </>
        ) : showPosture ? null : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>
              {state === "idle"
                ? "Tap record to begin a capture session"
                : state === "recording"
                  ? "Watching posture and listening..."
                  : state === "processing"
                    ? "Analyzing the session..."
                    : state === "error"
                      ? "Something went wrong. Try again."
                      : "Getting ready..."}
            </Text>
            {state === "error" && (
              <Pressable style={styles.retryButton} onPress={start}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      <SessionControls
        isRecording={state === "recording"}
        onStart={start}
        onStop={stop}
        onCancel={
          result
            ? () => {
                cancel();
              }
            : cancel
        }
        elapsedMs={elapsedMs}
        disabled={state === "processing" || state === "stopping"}
      />

      <SafetyDisclaimer />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.background,
    padding: space["2xl"],
  },
  body: {
    flex: 1,
  },
  guardContainer: {
    flex: 1,
    backgroundColor: color.background,
    padding: space["2xl"],
    justifyContent: "center",
    alignItems: "center",
    gap: space.lg,
  },
  header: {
    alignItems: "center",
    marginBottom: space.lg,
    gap: space.xs,
  },
  dogName: {
    ...font.h2,
    color: color.textPrimary,
  },
  stateLabel: {
    ...font.label,
    color: color.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  guardMessage: {
    ...font.body,
    color: color.textTertiary,
    textAlign: "center",
  },
  primaryButton: {
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space["3xl"],
  },
  primaryButtonText: {
    ...font.button,
    color: color.textInverse,
  },
  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    ...font.body,
    color: color.textTertiary,
    textAlign: "center",
    lineHeight: lineHeight.relaxed,
  },
  retryButton: {
    marginTop: space.lg,
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space["3xl"],
  },
  retryText: {
    ...font.buttonSmall,
    color: color.textInverse,
  },
});
