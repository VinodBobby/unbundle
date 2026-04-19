import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { submitFeedback } from "@unbundle/api-client";
import { useApp } from "../context/AppContext";
import { color, font, space, radius, lineHeight, opacity } from "../theme";

interface FeedbackCardProps {
  sessionId: string;
  onSubmitted?: () => void;
}

export function FeedbackCard({ sessionId, onSubmitted }: FeedbackCardProps) {
  const { client } = useApp();
  const [accurate, setAccurate] = useState<boolean | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (accurate === null) return;
    setSubmitting(true);
    try {
      await submitFeedback(client, sessionId, {
        accurate,
        notes: notes.trim() || undefined,
      });
      setSubmitted(true);
      onSubmitted?.();
    } catch {
      Alert.alert("Feedback Error", "Could not submit feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <View style={styles.container}>
        <Text style={styles.thankYou}>Thanks for your feedback!</Text>
        <Text style={styles.thankYouSub}>
          This helps improve future behavior estimates.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Was this estimate accurate?</Text>

      <View style={styles.options}>
        <Pressable
          style={[styles.optionButton, accurate === true && styles.optionSelected]}
          onPress={() => setAccurate(true)}
        >
          <Text
            style={[styles.optionText, accurate === true && styles.optionTextSelected]}
          >
            Yes
          </Text>
        </Pressable>
        <Pressable
          style={[styles.optionButton, accurate === false && styles.optionSelected]}
          onPress={() => setAccurate(false)}
        >
          <Text
            style={[styles.optionText, accurate === false && styles.optionTextSelected]}
          >
            No
          </Text>
        </Pressable>
      </View>

      <TextInput
        style={styles.notesInput}
        placeholder="Optional notes (what did you observe?)"
        placeholderTextColor={color.textMuted}
        value={notes}
        onChangeText={setNotes}
        multiline
        maxLength={2000}
        textAlignVertical="top"
      />

      <Pressable
        style={[styles.submitButton, (accurate === null || submitting) && styles.submitDisabled]}
        onPress={handleSubmit}
        disabled={accurate === null || submitting}
      >
        <Text style={styles.submitText}>
          {submitting ? "Submitting..." : "Submit Feedback"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surfaceSubtle,
    borderWidth: 1,
    borderColor: color.borderDefault,
    borderRadius: radius.lg,
    padding: space.lg,
    marginTop: space.lg,
    gap: space.md,
  },
  title: {
    ...font.h3,
    color: color.textSecondary,
  },
  options: {
    flexDirection: "row",
    gap: space.md,
  },
  optionButton: {
    flex: 1,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.borderInput,
    backgroundColor: color.surface,
    alignItems: "center",
  },
  optionSelected: {
    borderColor: color.primary,
    backgroundColor: color.primaryLight,
  },
  optionText: {
    ...font.body,
    fontWeight: "500",
    color: color.textTertiary,
  },
  optionTextSelected: {
    color: color.primary,
  },
  notesInput: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.borderInput,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    ...font.bodySmall,
    color: color.textSecondary,
    minHeight: 64,
  },
  submitButton: {
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    alignItems: "center",
  },
  submitDisabled: {
    opacity: opacity.disabled,
  },
  submitText: {
    ...font.buttonSmall,
    color: color.textInverse,
  },
  thankYou: {
    ...font.h3,
    color: color.success,
    textAlign: "center",
  },
  thankYouSub: {
    ...font.label,
    color: color.textTertiary,
    textAlign: "center",
  },
});
