import { View, Text, StyleSheet } from "react-native";
import { SessionControls } from "../../components/SessionControls";
import { useAnalysisSession } from "../../hooks/useAnalysisSession";
import { AnalysisResultCard } from "../../components/AnalysisResultCard";

export default function SessionScreen() {
  const { state, start, stop, cancel, elapsedMs, result } = useAnalysisSession();

  return (
    <View style={styles.container}>
      <Text style={styles.stateLabel}>Status: {state}</Text>

      {result ? (
        <AnalysisResultCard result={result} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>
            {state === "idle"
              ? "Tap record to begin a capture session"
              : state === "recording"
                ? "Listening to your dog..."
                : state === "processing"
                  ? "Analyzing audio..."
                  : "Getting ready..."}
          </Text>
        </View>
      )}

      <SessionControls
        isRecording={state === "recording"}
        onStart={start}
        onStop={stop}
        onCancel={cancel}
        elapsedMs={elapsedMs}
        disabled={state === "processing" || state === "stopping"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafafa",
    padding: 24,
  },
  stateLabel: {
    fontSize: 13,
    color: "#9ca3af",
    textAlign: "center",
    marginBottom: 16,
    textTransform: "uppercase",
    letterSpacing: 1,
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
  },
});
