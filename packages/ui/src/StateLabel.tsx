import { View, Text, StyleSheet } from "react-native";

interface StateLabelProps {
  state: string;
  confidence: number;
}

const STATE_COLORS: Record<string, string> = {
  alert: "#f59e0b",
  play: "#22c55e",
  "attention-seeking": "#3b82f6",
  frustration: "#f97316",
  distress: "#ef4444",
  discomfort: "#dc2626",
  uncertain: "#9ca3af",
};

function formatState(state: string): string {
  return state
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function StateLabel({ state, confidence }: StateLabelProps) {
  const color = STATE_COLORS[state] ?? "#6b7280";
  const pct = Math.round(confidence * 100);

  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{formatState(state)}</Text>
      <Text style={styles.confidence}>{pct}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
    alignSelf: "flex-start",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  text: {
    fontSize: 14,
    fontWeight: "600",
  },
  confidence: {
    fontSize: 12,
    color: "#9ca3af",
  },
});
