import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { SafetyDisclaimer } from "@unbundle/ui";
import { useApp } from "../../context/AppContext";
import { color, font, space, radius, lineHeight } from "../../theme";

export default function HomeScreen() {
  const router = useRouter();
  const { isAuthenticated, selectedDog } = useApp();

  const handleStartSession = () => {
    if (!isAuthenticated) {
      router.push("/auth");
      return;
    }
    if (!selectedDog) {
      router.push("/(tabs)/profile");
      return;
    }
    router.push("/(tabs)/session");
  };

  return (
    <View style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.title}>Unbundle</Text>
        <Text style={styles.subtitle}>
          Understand what your dog likely wants or feels
        </Text>
      </View>

      {isAuthenticated && !selectedDog && (
        <View style={styles.hint}>
          <Text style={styles.hintText}>
            Add a dog profile first to start a session
          </Text>
        </View>
      )}

      {isAuthenticated && selectedDog && (
        <View style={styles.hint}>
          <Text style={styles.hintText}>
            Recording for: {selectedDog.name}
          </Text>
        </View>
      )}

      <Pressable style={styles.primaryButton} onPress={handleStartSession}>
        <Text style={styles.primaryButtonText}>
          {!isAuthenticated ? "Sign In to Start" : !selectedDog ? "Add Your Dog" : "Start Session"}
        </Text>
      </Pressable>

      {isAuthenticated && (
        <Pressable style={styles.textLink} onPress={() => router.push("/auth")}>
          <Text style={styles.textLinkLabel}>Signed in</Text>
        </Pressable>
      )}

      <View style={styles.spacer} />
      <SafetyDisclaimer />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.background,
    padding: space["2xl"],
  },
  hero: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    ...font.display,
    color: color.textPrimary,
    marginBottom: space.sm,
  },
  subtitle: {
    ...font.body,
    color: color.textTertiary,
    textAlign: "center",
    lineHeight: lineHeight.relaxed,
  },
  hint: {
    backgroundColor: color.surfaceMuted,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    marginBottom: space.md,
  },
  hintText: {
    ...font.bodySmall,
    color: color.textTertiary,
    textAlign: "center",
  },
  primaryButton: {
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    paddingVertical: space.lg,
    alignItems: "center",
    marginBottom: space.sm,
  },
  primaryButtonText: {
    ...font.button,
    color: color.textInverse,
  },
  textLink: {
    alignItems: "center",
    paddingVertical: space.sm,
  },
  textLinkLabel: {
    ...font.label,
    color: color.textMuted,
  },
  spacer: {
    height: space.lg,
  },
});
