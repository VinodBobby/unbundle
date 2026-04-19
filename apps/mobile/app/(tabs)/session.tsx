import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { SessionControls } from "../../components/SessionControls";
import { useAnalysisSession } from "../../hooks/useAnalysisSession";
import { AnalysisResultCard } from "../../components/AnalysisResultCard";
import { FeedbackCard } from "../../components/FeedbackCard";
import { SafetyDisclaimer } from "@unbundle/ui";
import { useApp } from "../../context/AppContext";

export default function SessionScreen() {
  const { isAuthenticated, selectedDog } = useApp();
  const router = useRouter();
  const { state, start, stop, cancel, elapsedMs, result, sessionId } =
    useAnalysisSession();

  if (!isAuthenticated) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.message}>Sign in to start a session</Text>
        <Pressable style={styles.actionButton} onPress={() => router.push("/auth")}>
          <Text style={styles.actionButtonText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  if (!selectedDog) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.message}>Add a dog profile before recording</Text>
        <Pressable style={styles.actionButton} onPress={() => router.push("/(tabs)/profile")}>
          <Text style={styles.actionButtonText}>Add Dog</Text>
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

      {result ? (
        <>
          <AnalysisResultCard result={result} />
          {sessionId && <FeedbackCard sessionId={sessionId} />}
        </>
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>
            {state === "idle"
              ? "Tap record to begin a capture session"
              : state === "recording"
                ? "Listening to your dog..."
                : state === "processing"
                  ? "Analyzing audio..."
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

      <SessionControls
        isRecording={state === "recording"}
        onStart={start}
        onStop={stop}
        onCancel={result ? () => { cancel(); } : cancel}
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
    backgroundColor: "#fafafa",
    padding: 24,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: "#fafafa",
    padding: 24,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  header: {
    alignItems: "center",
    marginBottom: 16,
    gap: 4,
  },
  dogName: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
  },
  stateLabel: {
    fontSize: 13,
    color: "#9ca3af",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  message: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
  },
  actionButton: {
    backgroundColor: "#6366f1",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  actionButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 24,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: "#6366f1",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 28,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
});
