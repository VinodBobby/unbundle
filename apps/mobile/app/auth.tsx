import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { useApp } from "../context/AppContext";
import { color, font, space, radius, lineHeight, opacity } from "../theme";

export default function AuthScreen() {
  const { client, setAuth } = useApp();
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password.trim()) {
      setErrorMsg("Please enter email and password.");
      return;
    }

    setLoading(true);
    try {
      const endpoint = isLogin ? "/v1/auth/login" : "/v1/auth/register";
      const result = await client.post<{ token: string; user_id: string }>(endpoint, {
        email: email.trim(),
        password,
      });
      setAuth({ token: result.token, userId: result.user_id });
      router.replace("/(tabs)");
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "error" in err
        ? (err as { error: { message: string } }).error.message
        : "Could not connect. Check your connection and try again.";
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.inner}>
        <Text style={styles.title}>Unbundle</Text>
        <Text style={styles.subtitle}>
          {isLogin ? "Sign in to continue" : "Create your account"}
        </Text>

        {errorMsg && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={color.textMuted}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={color.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={isLogin ? "current-password" : "new-password"}
        />

        <Pressable
          style={[styles.primaryButton, loading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.primaryButtonText}>
            {loading ? "..." : isLogin ? "Sign In" : "Create Account"}
          </Text>
        </Pressable>

        <Pressable onPress={() => setIsLogin(!isLogin)} style={styles.toggle}>
          <Text style={styles.toggleText}>
            {isLogin ? "Need an account? Register" : "Already have an account? Sign in"}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.background,
  },
  inner: {
    flex: 1,
    justifyContent: "center",
    padding: space["2xl"],
    gap: space.lg,
  },
  title: {
    ...font.display,
    color: color.textPrimary,
    textAlign: "center",
  },
  subtitle: {
    ...font.body,
    color: color.textTertiary,
    textAlign: "center",
    marginBottom: space.lg,
  },
  input: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.borderInput,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    ...font.body,
    color: color.textPrimary,
  },
  primaryButton: {
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    paddingVertical: space.lg,
    alignItems: "center",
    marginTop: space.sm,
  },
  buttonDisabled: {
    opacity: opacity.disabled,
  },
  primaryButtonText: {
    ...font.button,
    color: color.textInverse,
  },
  toggle: {
    alignItems: "center",
    paddingVertical: space.md,
  },
  toggleText: {
    ...font.bodySmall,
    color: color.primary,
  },
  errorBanner: {
    backgroundColor: color.errorLight,
    borderWidth: 1,
    borderColor: color.errorBorder,
    borderRadius: radius.lg,
    padding: space.md,
  },
  errorText: {
    ...font.bodySmall,
    color: color.error,
    textAlign: "center",
    lineHeight: lineHeight.normal,
  },
});
