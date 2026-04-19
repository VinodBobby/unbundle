import { View, Text, StyleSheet, ScrollView } from "react-native";
import type { AnalysisResult } from "@unbundle/domain";
import { ConfidenceBar, StateLabel, SafetyDisclaimer } from "@unbundle/ui";
import { color, font, space, lineHeight } from "../theme";

interface AnalysisResultCardProps {
  result: AnalysisResult;
}

export function AnalysisResultCard({ result }: AnalysisResultCardProps) {
  const { primaryEstimate, alternativeEstimates, evidence, suggestedNextStep } = result;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Primary Estimate</Text>
        <StateLabel
          state={primaryEstimate.likelyState}
          confidence={primaryEstimate.confidence}
        />
        <View style={styles.bars}>
          <ConfidenceBar label="Overall" confidence={result.overallConfidence} />
          <ConfidenceBar label="Arousal" confidence={primaryEstimate.confidence} />
        </View>
      </View>

      {alternativeEstimates.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alternative Estimates</Text>
          {alternativeEstimates.map((est, i) => (
            <StateLabel key={i} state={est.likelyState} confidence={est.confidence} />
          ))}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Evidence</Text>
        {evidence.map((e, i) => (
          <Text key={i} style={styles.evidence}>
            {e}
          </Text>
        ))}
      </View>

      {suggestedNextStep && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Suggested Next Step</Text>
          <Text style={styles.suggestion}>{suggestedNextStep}</Text>
        </View>
      )}

      <SafetyDisclaimer />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    marginBottom: space.xl,
    gap: space.sm,
  },
  sectionTitle: {
    ...font.label,
    color: color.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: space.xs,
  },
  bars: {
    marginTop: space.sm,
    gap: space.xs,
  },
  evidence: {
    ...font.bodySmall,
    color: color.textTertiary,
    lineHeight: lineHeight.normal,
    paddingLeft: space.md,
  },
  suggestion: {
    ...font.bodySmall,
    color: color.textSecondary,
    fontStyle: "italic",
    lineHeight: lineHeight.normal,
  },
});
