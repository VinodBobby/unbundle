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
        <Text style={styles.title}>Dog Profiles</Text>
        <Text style={styles.empty}>Sign in to manage your dog profiles.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Text style={styles.title}>Dog Profiles</Text>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={fetchProfiles}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}

      {profiles.length === 0 && !showForm && !loading && !error && (
        <Text style={styles.empty}>No dogs yet. Add your first dog below.</Text>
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
            value={name}
            onChangeText={setName}
            autoFocus
          />
          <TextInput
            style={styles.input}
            placeholder="Breed (optional)"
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
          style={styles.signOutButton}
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
    backgroundColor: "#fafafa",
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 16,
  },
  empty: {
    fontSize: 16,
    color: "#9ca3af",
    textAlign: "center",
    marginTop: 40,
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
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  profileCardSelected: {
    borderColor: "#6366f1",
    backgroundColor: "#f5f3ff",
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  profileBreed: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 2,
  },
  selectedBadge: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6366f1",
    backgroundColor: "#e0e7ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
  },
  form: {
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  formButtons: {
    flexDirection: "row",
    gap: 12,
  },
  saveButton: {
    flex: 1,
    backgroundColor: "#6366f1",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#6b7280",
    fontSize: 16,
    fontWeight: "600",
  },
  addButton: {
    backgroundColor: "#6366f1",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  errorBanner: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    alignItems: "center",
    gap: 10,
  },
  errorText: {
    fontSize: 14,
    color: "#dc2626",
    textAlign: "center",
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: "#6366f1",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  footer: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    gap: 10,
  },
  footerLink: {
    paddingVertical: 10,
    alignItems: "center",
  },
  footerLinkText: {
    fontSize: 14,
    color: "#6366f1",
    fontWeight: "500",
  },
  signOutButton: {
    paddingVertical: 10,
    alignItems: "center",
  },
  signOutText: {
    fontSize: 14,
    color: "#dc2626",
    fontWeight: "500",
  },
});
