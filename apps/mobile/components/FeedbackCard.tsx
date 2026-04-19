import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { submitFeedback } from "@unbundle/api-client";
import { useApp } from "../context/AppContext";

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

      <View style={styles.buttons}>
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
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    gap: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
  },
  buttons: {
    flexDirection: "row",
    gap: 12,
  },
  optionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#d1d5db",
    backgroundColor: "#ffffff",
    alignItems: "center",
  },
  optionSelected: {
    borderColor: "#6366f1",
    backgroundColor: "#eef2ff",
  },
  optionText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#6b7280",
  },
  optionTextSelected: {
    color: "#6366f1",
  },
  notesInput: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 64,
    color: "#374151",
  },
  submitButton: {
    backgroundColor: "#6366f1",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  submitDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  thankYou: {
    fontSize: 15,
    fontWeight: "600",
    color: "#059669",
    textAlign: "center",
  },
  thankYouSub: {
    fontSize: 13,
    color: "#6b7280",
    textAlign: "center",
  },
});
