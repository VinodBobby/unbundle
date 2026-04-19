import { View, Text, StyleSheet } from "react-native";

interface ConfidenceBarProps {
  confidence: number;
  label?: string;
}

function getBarColor(confidence: number): string {
  if (confidence >= 0.7) return "#22c55e";
  if (confidence >= 0.4) return "#eab308";
  return "#ef4444";
}

export function ConfidenceBar({ confidence, label }: ConfidenceBarProps) {
  const pct = Math.round(confidence * 100);
  const color = getBarColor(confidence);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.pct}>{pct}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 4,
  },
  label: {
    fontSize: 13,
    color: "#6b7280",
    width: 80,
  },
  track: {
    flex: 1,
    height: 8,
    backgroundColor: "#e5e7eb",
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 4,
  },
  pct: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
    width: 40,
    textAlign: "right",
  },
});
