import { View, Text, Pressable, StyleSheet, ScrollView, Linking } from "react-native";
import { useRouter } from "expo-router";
import { DISCLAIMER_TEXT } from "@unbundle/domain";

const PRIVACY_POLICY_URL = "https://unbundle.app/privacy";
const TERMS_OF_SERVICE_URL = "https://unbundle.app/terms";
const SUPPORT_EMAIL = "support@unbundle.app";

function openUrl(url: string) {
  Linking.openURL(url);
}

export default function LegalScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>About Unbundle</Text>
      <Text style={styles.version}>Version 0.1.0</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>What This App Does</Text>
        <Text style={styles.body}>
          Unbundle uses AI to estimate your dog's likely behavioral state based
          on audio and video captured during a session. It provides probabilistic
          estimates with confidence scores — it is not a diagnosis or veterinary
          advice.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Disclaimer</Text>
        <Text style={styles.body}>{DISCLAIMER_TEXT}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Privacy & Data</Text>
        <Text style={styles.body}>
          Audio and video are captured only during active sessions — never in the
          background. Clip uploads require your explicit consent each session.
          Dog profiles contain no personally identifiable information beyond the
          dog's name.
        </Text>
      </View>

      <View style={styles.links}>
        <Pressable style={styles.linkButton} onPress={() => openUrl(PRIVACY_POLICY_URL)}>
          <Text style={styles.linkText}>Privacy Policy</Text>
        </Pressable>

        <Pressable style={styles.linkButton} onPress={() => openUrl(TERMS_OF_SERVICE_URL)}>
          <Text style={styles.linkText}>Terms of Service</Text>
        </Pressable>

        <Pressable
          style={styles.linkButton}
          onPress={() => openUrl(`mailto:${SUPPORT_EMAIL}`)}
        >
          <Text style={styles.linkText}>Contact Support</Text>
        </Pressable>
      </View>

      <Pressable style={styles.closeButton} onPress={() => router.back()}>
        <Text style={styles.closeText}>Close</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafafa",
  },
  content: {
    padding: 24,
    paddingBottom: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
  },
  version: {
    fontSize: 14,
    color: "#9ca3af",
    textAlign: "center",
    marginTop: 4,
    marginBottom: 24,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
  },
  body: {
    fontSize: 14,
    color: "#6b7280",
    lineHeight: 22,
  },
  links: {
    gap: 10,
    marginTop: 8,
    marginBottom: 24,
  },
  linkButton: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  linkText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#6366f1",
  },
  closeButton: {
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  closeText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6b7280",
  },
});
