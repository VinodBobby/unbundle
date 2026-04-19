import { View, Text, Pressable, StyleSheet } from "react-native";
import { color, font, space, radius } from "../theme";

interface SessionControlsProps {
  isRecording: boolean;
  onStart: () => void;
  onStop: () => void;
  onCancel: () => void;
  elapsedMs: number;
  disabled?: boolean;
}

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

export function SessionControls({
  isRecording,
  onStart,
  onStop,
  onCancel,
  elapsedMs,
  disabled,
}: SessionControlsProps) {
  return (
    <View style={styles.container}>
      {isRecording && <Text style={styles.timer}>{formatTime(elapsedMs)}</Text>}

      <View style={styles.buttons}>
        {isRecording ? (
          <Pressable
            style={[styles.button, styles.stopButton]}
            onPress={onStop}
            disabled={disabled}
          >
            <Text style={styles.buttonText}>Stop</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.button, styles.startButton]}
            onPress={onStart}
            disabled={disabled}
          >
            <Text style={styles.buttonText}>Record</Text>
          </Pressable>
        )}

        <Pressable
          style={[styles.button, styles.cancelButton]}
          onPress={onCancel}
          disabled={disabled}
        >
          <Text style={[styles.buttonText, styles.cancelText]}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: space["2xl"],
    gap: space.lg,
  },
  timer: {
    ...font.timer,
    color: color.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  buttons: {
    flexDirection: "row",
    gap: space.lg,
  },
  button: {
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space["3xl"],
    minWidth: 120,
    alignItems: "center",
  },
  startButton: {
    backgroundColor: color.record,
  },
  stopButton: {
    backgroundColor: color.stopButton,
  },
  cancelButton: {
    backgroundColor: color.surfaceMuted,
  },
  buttonText: {
    ...font.button,
    color: color.textInverse,
  },
  cancelText: {
    color: color.textTertiary,
  },
});
