import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { SafetyDisclaimer } from "@unbundle/ui";
import { useApp } from "../../context/AppContext";

export default function HomeScreen() {
  const router = useRouter();
  const { isAuthenticated, selectedDog, auth } = useApp();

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

      <Pressable style={styles.button} onPress={handleStartSession}>
        <Text style={styles.buttonText}>
          {!isAuthenticated ? "Sign In to Start" : !selectedDog ? "Add Your Dog" : "Start Session"}
        </Text>
      </Pressable>

      {isAuthenticated && (
        <Pressable style={styles.secondaryButton} onPress={() => router.push("/auth")}>
          <Text style={styles.secondaryText}>Signed in</Text>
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
    backgroundColor: "#fafafa",
    padding: 24,
  },
  hero: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 36,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 24,
  },
  hint: {
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  hintText: {
    fontSize: 14,
    color: "#6b7280",
    textAlign: "center",
  },
  button: {
    backgroundColor: "#6366f1",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 8,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "600",
  },
  secondaryButton: {
    alignItems: "center",
    paddingVertical: 8,
  },
  secondaryText: {
    color: "#9ca3af",
    fontSize: 13,
  },
  spacer: {
    height: 16,
  },
});
