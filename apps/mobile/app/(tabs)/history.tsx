import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import type { Session } from "@unbundle/domain";
import { listSessions } from "@unbundle/api-client";
import { StateLabel } from "@unbundle/ui";
import { useApp } from "../../context/AppContext";

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(ms: number | null): string {
  if (!ms) return "-";
  const sec = Math.floor(ms / 1000);
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}:${rem.toString().padStart(2, "0")}`;
}

export default function HistoryScreen() {
  const { client, isAuthenticated } = useApp();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSessions = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const data = await listSessions(client, { limit: 50 });
      setSessions(data);
    } catch {
      setError("Could not load sessions. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [client, isAuthenticated]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  if (!isAuthenticated) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.title}>Session History</Text>
        <Text style={styles.empty}>Sign in to see your past sessions.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={fetchSessions}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Session History</Text>

      {sessions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.empty}>No sessions yet. Start recording to see results here.</Text>
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardDate}>{formatDate(item.startedAt)}</Text>
                <Text style={styles.cardDuration}>{formatDuration(item.durationMs)}</Text>
              </View>
              <View style={styles.cardBody}>
                <View style={styles.statusRow}>
                  <Text style={styles.statusLabel}>Status:</Text>
                  <Text
                    style={[
                      styles.statusValue,
                      item.status === "complete" && styles.statusComplete,
                      item.status === "failed" && styles.statusFailed,
                    ]}
                  >
                    {item.status}
                  </Text>
                </View>
                <Text style={styles.modeLabel}>
                  {item.captureMode === "audio-only" ? "Audio only" : "Audio + Video"}
                </Text>
              </View>
            </View>
          )}
          style={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafafa",
    padding: 24,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: "#fafafa",
    padding: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  empty: {
    fontSize: 16,
    color: "#9ca3af",
    textAlign: "center",
  },
  list: {
    flex: 1,
  },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  cardDate: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  cardDuration: {
    fontSize: 14,
    color: "#6b7280",
    fontVariant: ["tabular-nums"],
  },
  cardBody: {
    gap: 4,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusLabel: {
    fontSize: 13,
    color: "#9ca3af",
  },
  statusValue: {
    fontSize: 13,
    fontWeight: "500",
    color: "#6b7280",
    textTransform: "capitalize",
  },
  statusComplete: {
    color: "#22c55e",
  },
  statusFailed: {
    color: "#ef4444",
  },
  modeLabel: {
    fontSize: 13,
    color: "#9ca3af",
  },
  errorText: {
    fontSize: 15,
    color: "#dc2626",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: "#6366f1",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 28,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
});
