import { View, Text, Pressable, StyleSheet, ScrollView, Linking } from "react-native";
import { useRouter } from "expo-router";
import { DISCLAIMER_TEXT } from "@unbundle/domain";
import { color, font, space, radius, lineHeight } from "../theme";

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
    backgroundColor: color.background,
  },
  content: {
    padding: space["2xl"],
    paddingBottom: space["4xl"],
  },
  title: {
    ...font.h1,
    color: color.textPrimary,
    textAlign: "center",
  },
  version: {
    ...font.bodySmall,
    color: color.textMuted,
    textAlign: "center",
    marginTop: space.xs,
    marginBottom: space["2xl"],
  },
  section: {
    marginBottom: space.xl,
  },
  sectionTitle: {
    ...font.h3,
    color: color.textSecondary,
    marginBottom: space.sm,
  },
  body: {
    ...font.bodySmall,
    color: color.textTertiary,
    lineHeight: lineHeight.normal,
  },
  links: {
    gap: space.md,
    marginTop: space.sm,
    marginBottom: space["2xl"],
  },
  linkButton: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.borderDefault,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
  },
  linkText: {
    ...font.body,
    fontWeight: "500",
    color: color.primary,
  },
  closeButton: {
    backgroundColor: color.surfaceMuted,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    alignItems: "center",
  },
  closeText: {
    ...font.button,
    color: color.textTertiary,
  },
});
