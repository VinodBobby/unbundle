import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import type { Session } from "@unbundle/domain";
import { listSessions } from "@unbundle/api-client";
import { useApp } from "../../context/AppContext";
import { color, font, space, radius, lineHeight } from "../../theme";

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
      <View style={styles.guardContainer}>
        <Text style={styles.pageTitle}>Session History</Text>
        <Text style={styles.emptyText}>Sign in to see your past sessions.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.guardContainer}>
        <ActivityIndicator size="large" color={color.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.guardContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={fetchSessions}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>Session History</Text>

      {sessions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No sessions yet. Start recording to see results here.</Text>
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
    backgroundColor: color.background,
    padding: space["2xl"],
  },
  guardContainer: {
    flex: 1,
    backgroundColor: color.background,
    padding: space["2xl"],
    justifyContent: "center",
    alignItems: "center",
  },
  pageTitle: {
    ...font.h1,
    color: color.textPrimary,
    marginBottom: space.lg,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    ...font.body,
    color: color.textMuted,
    textAlign: "center",
  },
  list: {
    flex: 1,
  },
  card: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.borderDefault,
    borderRadius: radius.lg,
    padding: space.lg,
    marginBottom: space.sm,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: space.sm,
  },
  cardDate: {
    ...font.bodySmall,
    fontWeight: "600",
    color: color.textSecondary,
  },
  cardDuration: {
    ...font.bodySmall,
    color: color.textTertiary,
    fontVariant: ["tabular-nums"],
  },
  cardBody: {
    gap: space.xs,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  statusLabel: {
    ...font.label,
    color: color.textMuted,
  },
  statusValue: {
    ...font.label,
    color: color.textTertiary,
    textTransform: "capitalize",
  },
  statusComplete: {
    color: color.success,
  },
  statusFailed: {
    color: color.error,
  },
  modeLabel: {
    ...font.label,
    color: color.textMuted,
  },
  errorText: {
    ...font.body,
    color: color.error,
    textAlign: "center",
    lineHeight: lineHeight.normal,
    marginBottom: space.md,
  },
  retryButton: {
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space["3xl"],
  },
  retryText: {
    ...font.buttonSmall,
    color: color.textInverse,
  },
});
