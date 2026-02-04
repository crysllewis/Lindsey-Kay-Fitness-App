import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Alert,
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

interface SessionRequest {
  id: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  date: string;
  startHour: number;
  status: string;
  createdAt: string;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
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

function RequestCard({
  item,
  index,
  onApprove,
  onReject,
  isProcessing,
}: {
  item: SessionRequest;
  index: number;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  isProcessing: boolean;
}) {
  const { theme } = useTheme();

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).duration(400)}>
      <Card style={styles.requestCard}>
        <View style={styles.requestInfo}>
          <View style={styles.clientRow}>
            <View style={[styles.avatarIcon, { backgroundColor: BrandColors.pink20 }]}>
              <Feather name="user" size={20} color={theme.primary} />
            </View>
            <View style={styles.clientDetails}>
              <ThemedText type="body" style={{ fontWeight: "600" }}>
                {item.clientName}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {item.clientEmail}
              </ThemedText>
            </View>
          </View>
          <View style={styles.sessionDetails}>
            <View style={styles.detailRow}>
              <Feather name="calendar" size={14} color={theme.primary} />
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {formatDate(item.date)} at {formatHour(item.startHour)}
              </ThemedText>
            </View>
          </View>
        </View>
        <View style={styles.actionButtons}>
          <Pressable
            style={[
              styles.rejectButton,
              { borderColor: theme.error, opacity: isProcessing ? 0.6 : 1 },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onReject(item.id);
            }}
            disabled={isProcessing}
            testID={`button-reject-${item.id}`}
          >
            <Feather name="x" size={16} color={theme.error} />
          </Pressable>
          <Pressable
            style={[
              styles.approveButton,
              { backgroundColor: theme.success, opacity: isProcessing ? 0.6 : 1 },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onApprove(item.id);
            }}
            disabled={isProcessing}
            testID={`button-approve-${item.id}`}
          >
            <Feather name="check" size={16} color={BrandColors.creamWhite} />
          </Pressable>
        </View>
      </Card>
    </Animated.View>
  );
}

function EmptyState() {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <View style={[styles.emptyIcon, { backgroundColor: BrandColors.pink20 }]}>
        <Feather name="inbox" size={48} color={theme.primary} />
      </View>
      <ThemedText type="h3" style={styles.emptyTitle}>
        No Pending Requests
      </ThemedText>
      <ThemedText
        type="body"
        style={[styles.emptyText, { color: theme.textSecondary }]}
      >
        When clients request sessions, they'll appear here for your approval.
      </ThemedText>
    </View>
  );
}

export default function TrainerRequestsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const { data: requestsData, refetch, isLoading } = useQuery<SessionRequest[]>({
    queryKey: ["/api/trainer/requests", user?.id],
    enabled: !!user?.id,
  });

  const approveMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      await apiRequest("PATCH", `/api/sessions/${sessionId}/status`, {
        status: "approved",
      });
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/schedule"] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", "Failed to approve request. Please try again.");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      await apiRequest("PATCH", `/api/sessions/${sessionId}/status`, {
        status: "rejected",
      });
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/requests"] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", "Failed to reject request. Please try again.");
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleApprove = (sessionId: string) => {
    Alert.alert(
      "Approve Request",
      "Are you sure you want to approve this session request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          onPress: () => approveMutation.mutate(sessionId),
        },
      ]
    );
  };

  const handleReject = (sessionId: string) => {
    Alert.alert(
      "Reject Request",
      "Are you sure you want to reject this session request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: () => rejectMutation.mutate(sessionId),
        },
      ]
    );
  };

  const requests = requestsData || [];
  const sortedRequests = [...requests].sort(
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
      data={sortedRequests}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <RequestCard
          item={item}
          index={index}
          onApprove={handleApprove}
          onReject={handleReject}
          isProcessing={approveMutation.isPending || rejectMutation.isPending}
        />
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
  requestCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
  },
  requestInfo: {
    flex: 1,
    gap: Spacing.md,
  },
  clientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  avatarIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  clientDetails: {
    flex: 1,
  },
  sessionDetails: {
    marginLeft: 56,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  actionButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  approveButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  rejectButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["5xl"],
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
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
