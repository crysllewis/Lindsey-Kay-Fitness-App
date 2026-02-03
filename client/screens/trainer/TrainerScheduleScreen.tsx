import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

interface TimeSlot {
  id: string;
  hour: number;
  clients: { id: string; name: string }[];
  maxClients: number;
}

interface DaySchedule {
  dayOfWeek: number;
  dayName: string;
  slots: TimeSlot[];
}

function formatHour(hour: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:00 ${period}`;
}

function ScheduleCard({ item, index }: { item: DaySchedule; index: number }) {
  const { theme, isDark } = useTheme();

  return (
    <Animated.View entering={FadeInDown.delay(index * 100).duration(400)}>
      <Card style={styles.dayCard}>
        <View style={styles.dayHeader}>
          <ThemedText type="h4">{item.dayName}</ThemedText>
          <View style={[styles.slotCountBadge, { backgroundColor: BrandColors.pink20 }]}>
            <ThemedText type="small" style={{ color: theme.primary, fontWeight: "600" }}>
              {item.slots.length} {item.slots.length === 1 ? "slot" : "slots"}
            </ThemedText>
          </View>
        </View>
        {item.slots.map((slot) => (
          <View
            key={slot.id}
            style={[styles.slotRow, { borderTopColor: isDark ? BrandColors.pink20 : theme.border }]}
          >
            <View style={styles.slotTime}>
              <Feather name="clock" size={14} color={theme.primary} />
              <ThemedText type="body" style={styles.slotTimeText}>
                {formatHour(slot.hour)}
              </ThemedText>
            </View>
            <View style={styles.slotInfo}>
              {slot.clients.length > 0 ? (
                <View style={styles.clientNames}>
                  {slot.clients.map((client, idx) => (
                    <ThemedText key={client.id} type="small" style={{ color: theme.textSecondary }}>
                      {client.name}
                      {idx < slot.clients.length - 1 ? ", " : ""}
                    </ThemedText>
                  ))}
                </View>
              ) : null}
              <View
                style={[
                  styles.capacityBadge,
                  {
                    backgroundColor:
                      slot.clients.length >= slot.maxClients
                        ? theme.error + "30"
                        : theme.success + "30",
                  },
                ]}
              >
                <ThemedText
                  type="small"
                  style={{
                    color:
                      slot.clients.length >= slot.maxClients
                        ? theme.error
                        : theme.success,
                    fontWeight: "700",
                  }}
                >
                  {slot.clients.length}/{slot.maxClients}
                </ThemedText>
              </View>
            </View>
          </View>
        ))}
      </Card>
    </Animated.View>
  );
}

function EmptyState() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <View style={styles.emptyContainer}>
      <Image
        source={require("../../../assets/images/empty-schedule.png")}
        style={styles.emptyImage}
        resizeMode="contain"
      />
      <ThemedText type="h3" style={styles.emptyTitle}>
        No Availability Set
      </ThemedText>
      <ThemedText
        type="body"
        style={[styles.emptyText, { color: theme.textSecondary }]}
      >
        Add your available hours so clients can book sessions with you.
      </ThemedText>
      <Pressable
        style={[styles.emptyButton, { backgroundColor: theme.primary }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          navigation.navigate("AddAvailability");
        }}
      >
        <Feather name="plus" size={20} color={BrandColors.creamWhite} />
        <ThemedText type="body" style={{ color: BrandColors.creamWhite, fontWeight: "600" }}>
          Add Availability
        </ThemedText>
      </Pressable>
    </View>
  );
}

export default function TrainerScheduleScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const { data: scheduleData, refetch, isLoading } = useQuery<DaySchedule[]>({
    queryKey: ["/api/trainer/schedule", user?.id],
    enabled: !!user?.id,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const schedule = scheduleData || [];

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
      data={schedule}
      keyExtractor={(item) => item.dayOfWeek.toString()}
      renderItem={({ item, index }) => <ScheduleCard item={item} index={index} />}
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
    gap: Spacing.lg,
  },
  dayCard: {
    padding: Spacing.lg,
  },
  dayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  slotCountBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  slotRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
  },
  slotTime: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  slotTimeText: {
    fontWeight: "500",
  },
  slotInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  clientNames: {
    flexDirection: "row",
    flexWrap: "wrap",
    maxWidth: 150,
  },
  capacityBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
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
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.xl,
  },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
});
