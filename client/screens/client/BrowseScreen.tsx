import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Image,
  Alert,
  ScrollView,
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

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface AvailableSlot {
  id: string;
  trainerId: string;
  trainerName: string;
  date: string;
  dayOfWeek: number;
  startHour: number;
  spotsLeft: number;
  maxClients: number;
}

function formatDate(dateStr: string): string {
  const parts = dateStr.split("-");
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

function SlotCard({
  item,
  index,
  onBook,
  isBooking,
}: {
  item: AvailableSlot;
  index: number;
  onBook: (slot: AvailableSlot) => void;
  isBooking: boolean;
}) {
  const { theme } = useTheme();

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(400)}>
      <Card style={styles.slotCard}>
        <View style={styles.slotHeader}>
          <View style={styles.dateInfo}>
            <View style={[styles.dateIcon, { backgroundColor: BrandColors.pink20 }]}>
              <Feather name="calendar" size={18} color={theme.primary} />
            </View>
            <View>
              <ThemedText type="body" style={{ fontWeight: "600" }}>
                {formatDate(item.date)}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {formatHour(item.startHour)} - {formatHour(item.startHour + 1)}
              </ThemedText>
            </View>
          </View>
          <View
            style={[
              styles.spotsBadge,
              {
                backgroundColor:
                  item.spotsLeft <= 1 ? theme.error + "30" : theme.success + "30",
              },
            ]}
          >
            <ThemedText
              type="small"
              style={{
                color: item.spotsLeft <= 1 ? theme.error : theme.success,
                fontWeight: "700",
              }}
            >
              {item.spotsLeft}/{item.maxClients}
            </ThemedText>
          </View>
        </View>
        <View style={[styles.slotFooter, { borderTopColor: BrandColors.pink20 }]}>
          <View style={styles.trainerRow}>
            <Feather name="user" size={14} color={theme.primary} />
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {item.trainerName}
            </ThemedText>
          </View>
          <Pressable
            style={[
              styles.bookButton,
              {
                backgroundColor: theme.primary,
                opacity: isBooking ? 0.6 : 1,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onBook(item);
            }}
            disabled={isBooking}
            testID={`button-request-${item.id}`}
          >
            <ThemedText type="small" style={{ color: BrandColors.creamWhite, fontWeight: "600" }}>
              Book
            </ThemedText>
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
      <Image
        source={require("../../../assets/images/empty-availability.png")}
        style={styles.emptyImage}
        resizeMode="contain"
      />
      <ThemedText type="h3" style={styles.emptyTitle}>
        No Open Slots
      </ThemedText>
      <ThemedText
        type="body"
        style={[styles.emptyText, { color: theme.textSecondary }]}
      >
        Check back later for available training sessions.
      </ThemedText>
    </View>
  );
}

export default function BrowseScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const { data: slotsData, refetch, isLoading } = useQuery<AvailableSlot[]>({
    queryKey: ["/api/availability", user?.trainerId, user?.id],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (user?.trainerId) params.set("trainerId", user.trainerId);
      if (user?.id) params.set("clientId", user.id);
      const url = `/api/availability?${params.toString()}`;
      const res = await fetch(new URL(url, (await import("@/lib/query-client")).getApiUrl()).toString());
      if (!res.ok) throw new Error("Failed to fetch availability");
      return res.json();
    },
    enabled: !!user?.id,
  });

  const bookMutation = useMutation({
    mutationFn: async (slot: AvailableSlot) => {
      await apiRequest("POST", "/api/sessions", {
        trainerId: slot.trainerId,
        clientId: user?.id,
        date: slot.date,
        startHour: slot.startHour,
      });
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (Platform.OS === "web") {
        window.alert("Session booked successfully!");
      } else {
        Alert.alert("Booked", "Your session has been confirmed.");
      }
      queryClient.invalidateQueries({ queryKey: ["/api/availability"] });
      queryClient.invalidateQueries({ queryKey: ["/api/client/sessions"] });
    },
    onError: (error: Error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (Platform.OS === "web") {
        window.alert(error.message || "Failed to book session.");
      } else {
        Alert.alert("Error", error.message || "Failed to book session. Please try again.");
      }
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleBook = (slot: AvailableSlot) => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        `Book session on ${formatDate(slot.date)} at ${formatHour(slot.startHour)}?`
      );
      if (confirmed) {
        bookMutation.mutate(slot);
      }
    } else {
      Alert.alert(
        "Book Session",
        `Book session on ${formatDate(slot.date)} at ${formatHour(slot.startHour)}?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Book",
            onPress: () => bookMutation.mutate(slot),
          },
        ]
      );
    }
  };

  const slots = slotsData || [];
  const filteredSlots = useMemo(() => {
    if (selectedDay === null) return slots;
    return slots.filter((slot) => slot.dayOfWeek === selectedDay);
  }, [slots, selectedDay]);

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View
        style={[
          styles.filterContainer,
          {
            paddingTop: headerHeight + Spacing.md,
            backgroundColor: theme.backgroundRoot,
          },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          <Pressable
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  selectedDay === null ? theme.primary : theme.backgroundDefault,
                borderColor: selectedDay === null ? theme.primary : isDark ? BrandColors.pink20 : theme.border,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSelectedDay(null);
            }}
          >
            <ThemedText
              type="small"
              style={{
                color: selectedDay === null ? BrandColors.creamWhite : theme.text,
                fontWeight: "600",
              }}
            >
              All Days
            </ThemedText>
          </Pressable>
          {DAYS.map((day, index) => (
            <Pressable
              key={day}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    selectedDay === index ? theme.primary : theme.backgroundDefault,
                  borderColor: selectedDay === index ? theme.primary : isDark ? BrandColors.pink20 : theme.border,
                },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedDay(index);
              }}
            >
              <ThemedText
                type="small"
                style={{
                  color: selectedDay === index ? BrandColors.creamWhite : theme.text,
                  fontWeight: "600",
                }}
              >
                {day}
              </ThemedText>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <FlatList
        style={styles.list}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: tabBarHeight + Spacing.xl },
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        data={filteredSlots}
        keyExtractor={(item) => `${item.id}-${item.date}-${item.startHour}`}
        renderItem={({ item, index }) => (
          <SlotCard
            item={item}
            index={index}
            onBook={handleBook}
            isBooking={bookMutation.isPending}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterContainer: {
    paddingBottom: Spacing.md,
  },
  filterScroll: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  filterChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  list: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  slotCard: {
    padding: Spacing.lg,
  },
  slotHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.md,
  },
  dateInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  dateIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  spotsBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  slotFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  trainerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  bookButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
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
