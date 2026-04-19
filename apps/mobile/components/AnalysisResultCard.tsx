import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import type { AnalysisResult } from "@unbundle/domain";
import { ConfidenceBar, StateLabel, SafetyDisclaimer } from "@unbundle/ui";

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
    marginBottom: 20,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  bars: {
    marginTop: 8,
    gap: 4,
  },
  evidence: {
    fontSize: 14,
    color: "#6b7280",
    lineHeight: 20,
    paddingLeft: 12,
  },
  suggestion: {
    fontSize: 14,
    color: "#4b5563",
    fontStyle: "italic",
    lineHeight: 20,
  },
});
