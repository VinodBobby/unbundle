import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";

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
    paddingVertical: 24,
    gap: 16,
  },
  timer: {
    fontSize: 48,
    fontWeight: "300",
    color: "#111827",
    fontVariant: ["tabular-nums"],
  },
  buttons: {
    flexDirection: "row",
    gap: 16,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    minWidth: 120,
    alignItems: "center",
  },
  startButton: {
    backgroundColor: "#ef4444",
  },
  stopButton: {
    backgroundColor: "#374151",
  },
  cancelButton: {
    backgroundColor: "#f3f4f6",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ffffff",
  },
  cancelText: {
    color: "#6b7280",
  },
});
