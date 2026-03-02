import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Image,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/query-client";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";

interface Session {
  id: string;
  trainerId: string;
  trainerName: string;
  date: string;
  startHour: number;
  status: string;
}

function formatDate(dateStr: string): string {
  const parts = dateStr.split("T")[0].split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatHour(hour: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:00 ${period}`;
}

function SessionCard({
  item,
  index,
  onCancel,
}: {
  item: Session;
  index: number;
  onCancel: (id: string) => void;
}) {
  const { theme } = useTheme();
  const isPast = new Date(item.date) < new Date();
  const isPending = item.status === "pending";

  const getStatusBadge = () => {
    if (isPending) {
      return (
        <View style={[styles.statusBadge, { backgroundColor: theme.primary + "30" }]}>
          <Feather name="clock" size={12} color={theme.primary} />
          <ThemedText type="small" style={{ color: theme.primary, fontWeight: "600" }}>
            Pending Approval
          </ThemedText>
        </View>
      );
    }
    return (
      <View style={[styles.statusBadge, { backgroundColor: theme.success + "30" }]}>
        <Feather name="check-circle" size={12} color={theme.success} />
        <ThemedText type="small" style={{ color: theme.success, fontWeight: "600" }}>
          Confirmed
        </ThemedText>
      </View>
    );
  };

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).duration(400)}>
      <Card style={[styles.sessionCard, isPast && { opacity: 0.6 }]}>
        <View style={styles.sessionInfo}>
          <View style={styles.dateContainer}>
            <View style={[styles.calendarIcon, { backgroundColor: BrandColors.pink20 }]}>
              <Feather name="calendar" size={20} color={theme.primary} />
            </View>
            <View style={styles.dateTextContainer}>
              <ThemedText type="body" style={{ fontWeight: "600" }}>
                {formatDate(item.date)}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {formatHour(item.startHour)} - {formatHour(item.startHour + 1)}
              </ThemedText>
            </View>
          </View>
          <View style={styles.trainerInfo}>
            <Feather name="user" size={14} color={theme.primary} />
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              with {item.trainerName}
            </ThemedText>
          </View>
          {getStatusBadge()}
        </View>
        {!isPast ? (
          <Pressable
            style={styles.cancelButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onCancel(item.id);
            }}
            testID={`button-cancel-${item.id}`}
          >
            <ThemedText type="small" style={{ color: theme.error, fontWeight: "600" }}>
              {isPending ? "Withdraw" : "Cancel"}
            </ThemedText>
          </Pressable>
        ) : null}
      </Card>
    </Animated.View>
  );
}

function EmptyState() {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Image
        source={require("../../../assets/images/empty-sessions.png")}
        style={styles.emptyImage}
        resizeMode="contain"
      />
      <ThemedText type="h3" style={styles.emptyTitle}>
        No Sessions Yet
      </ThemedText>
      <ThemedText
        type="body"
        style={[styles.emptyText, { color: theme.textSecondary }]}
      >
        Browse available times and request your first session.
      </ThemedText>
    </View>
  );
}

export default function ClientSessionsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const { data: sessionsData, refetch, isLoading } = useQuery<Session[]>({
    queryKey: ["/api/client/sessions", user?.id],
    enabled: !!user?.id,
  });

  const cancelMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      await apiRequest("DELETE", `/api/sessions/${sessionId}`);
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/client/sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/availability"] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", "Failed to cancel session. Please try again.");
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleCancel = (sessionId: string) => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm("Cancel this session? You can reschedule within the same week.");
      if (confirmed) {
        cancelMutation.mutate(sessionId);
      }
    } else {
      Alert.alert(
        "Cancel Session",
        "Cancel this session? You can reschedule within the same week.",
        [
          { text: "Keep Session", style: "cancel" },
          {
            text: "Cancel Session",
            style: "destructive",
            onPress: () => cancelMutation.mutate(sessionId),
          },
        ]
      );
    }
  };

  const sessions = sessionsData || [];
  const sortedSessions = [...sessions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return (
    <FlatList
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.contentContainer,
        {
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
        },
      ]}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={sortedSessions}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <SessionCard item={item} index={index} onCancel={handleCancel} />
      )}
      ListEmptyComponent={!isLoading ? <EmptyState /> : null}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  sessionCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
  },
  sessionInfo: {
    flex: 1,
    gap: Spacing.sm,
  },
  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  dateTextContainer: {
    flex: 1,
  },
  calendarIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  trainerInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginLeft: 56,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
    marginLeft: 56,
    alignSelf: "flex-start",
  },
  cancelButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["5xl"],
  },
  emptyImage: {
    width: 200,
    height: 200,
    marginBottom: Spacing.xl,
  },
  emptyTitle: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  emptyText: {
    textAlign: "center",
    paddingHorizontal: Spacing.xl,
  },
});
