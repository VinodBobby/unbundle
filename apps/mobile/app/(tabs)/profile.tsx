import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import type { DogProfile, CreateDogProfile } from "@unbundle/domain";
import { listDogProfiles, createDogProfile } from "@unbundle/api-client";
import { useApp } from "../../context/AppContext";
import { color, font, space, radius, lineHeight } from "../../theme";

export default function ProfileScreen() {
  const { client, isAuthenticated, selectedDog, setSelectedDog, setAuth } = useApp();
  const router = useRouter();
  const [profiles, setProfiles] = useState<DogProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");

  const fetchProfiles = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const data = await listDogProfiles(client);
      setProfiles(data);
      if (!selectedDog && data.length > 0) {
        setSelectedDog(data[0]!);
      }
    } catch {
      setError("Could not load profiles. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [client, isAuthenticated, selectedDog, setSelectedDog]);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert("Error", "Please enter your dog's name");
      return;
    }
    try {
      const newProfile = await createDogProfile(client, {
        name: name.trim(),
        breed: breed.trim() || undefined,
      } as CreateDogProfile);
      setProfiles((prev) => [...prev, newProfile]);
      setSelectedDog(newProfile);
      setShowForm(false);
      setName("");
      setBreed("");
    } catch {
      Alert.alert("Error", "Failed to create profile");
    }
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <Text style={styles.pageTitle}>Dog Profiles</Text>
        <Text style={styles.emptyText}>Sign in to manage your dog profiles.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Text style={styles.pageTitle}>Dog Profiles</Text>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={fetchProfiles}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}

      {profiles.length === 0 && !showForm && !loading && !error && (
        <Text style={styles.emptyText}>No dogs yet. Add your first dog below.</Text>
      )}

      <FlatList
        data={profiles}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            style={[
              styles.profileCard,
              selectedDog?.id === item.id && styles.profileCardSelected,
            ]}
            onPress={() => setSelectedDog(item)}
          >
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{item.name}</Text>
              {item.breed && <Text style={styles.profileBreed}>{item.breed}</Text>}
            </View>
            {selectedDog?.id === item.id && (
              <Text style={styles.selectedBadge}>Active</Text>
            )}
          </Pressable>
        )}
        style={styles.list}
        contentContainerStyle={profiles.length === 0 ? styles.emptyList : undefined}
      />

      {showForm ? (
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Dog's name"
            placeholderTextColor={color.textMuted}
            value={name}
            onChangeText={setName}
            autoFocus
          />
          <TextInput
            style={styles.input}
            placeholder="Breed (optional)"
            placeholderTextColor={color.textMuted}
            value={breed}
            onChangeText={setBreed}
          />
          <View style={styles.formButtons}>
            <Pressable style={styles.saveButton} onPress={handleCreate}>
              <Text style={styles.saveButtonText}>Save</Text>
            </Pressable>
            <Pressable
              style={styles.cancelButton}
              onPress={() => {
                setShowForm(false);
                setName("");
                setBreed("");
              }}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable style={styles.addButton} onPress={() => setShowForm(true)}>
          <Text style={styles.addButtonText}>+ Add Dog</Text>
        </Pressable>
      )}

      <View style={styles.footer}>
        <Pressable style={styles.footerLink} onPress={() => router.push("/legal")}>
          <Text style={styles.footerLinkText}>About & Privacy</Text>
        </Pressable>
        <Pressable
          style={styles.footerLink}
          onPress={() => {
            setAuth(null);
            router.replace("/(tabs)");
          }}
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.background,
    padding: space["2xl"],
  },
  pageTitle: {
    ...font.h1,
    color: color.textPrimary,
    marginBottom: space.lg,
  },
  emptyText: {
    ...font.body,
    color: color.textMuted,
    textAlign: "center",
    marginTop: space["3xl"],
  },
  list: {
    flex: 1,
  },
  emptyList: {
    flex: 1,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.borderDefault,
    borderRadius: radius.lg,
    padding: space.lg,
    marginBottom: space.sm,
  },
  profileCardSelected: {
    borderColor: color.primary,
    backgroundColor: color.primarySurface,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    ...font.h2,
    color: color.textPrimary,
  },
  profileBreed: {
    ...font.bodySmall,
    color: color.textTertiary,
    marginTop: 2,
  },
  selectedBadge: {
    ...font.caption,
    fontWeight: "600",
    color: color.primary,
    backgroundColor: color.primaryMuted,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  form: {
    gap: space.md,
    paddingTop: space.lg,
    borderTopWidth: 1,
    borderTopColor: color.borderDefault,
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
  formButtons: {
    flexDirection: "row",
    gap: space.md,
  },
  saveButton: {
    flex: 1,
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    alignItems: "center",
  },
  saveButtonText: {
    ...font.button,
    color: color.textInverse,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: color.surfaceMuted,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    alignItems: "center",
  },
  cancelButtonText: {
    ...font.button,
    color: color.textTertiary,
  },
  addButton: {
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    alignItems: "center",
    marginTop: space.lg,
  },
  addButtonText: {
    ...font.button,
    color: color.textInverse,
  },
  errorBanner: {
    backgroundColor: color.errorLight,
    borderWidth: 1,
    borderColor: color.errorBorder,
    borderRadius: radius.lg,
    padding: space.md,
    marginBottom: space.md,
    alignItems: "center",
    gap: space.md,
  },
  errorText: {
    ...font.bodySmall,
    color: color.error,
    textAlign: "center",
    lineHeight: lineHeight.normal,
  },
  retryButton: {
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    paddingVertical: space.sm,
    paddingHorizontal: space.xl,
  },
  retryText: {
    ...font.buttonSmall,
    color: color.textInverse,
  },
  footer: {
    marginTop: space.xl,
    paddingTop: space.lg,
    borderTopWidth: 1,
    borderTopColor: color.borderDefault,
    gap: space.sm,
  },
  footerLink: {
    paddingVertical: space.sm,
    alignItems: "center",
  },
  footerLinkText: {
    ...font.bodySmall,
    fontWeight: "500",
    color: color.primary,
  },
  signOutText: {
    ...font.bodySmall,
    fontWeight: "500",
    color: color.error,
  },
});
