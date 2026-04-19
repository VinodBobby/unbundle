import { Text, StyleSheet } from "react-native";
import { DISCLAIMER_TEXT } from "@unbundle/domain";

export function SafetyDisclaimer() {
  return <Text style={styles.text}>{DISCLAIMER_TEXT}</Text>;
}

const styles = StyleSheet.create({
  text: {
    fontSize: 11,
    color: "#9ca3af",
    textAlign: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    lineHeight: 16,
  },
});
