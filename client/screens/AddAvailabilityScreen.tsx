import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Alert,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/query-client";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";

const DAYS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

const HOURS = Array.from({ length: 14 }, (_, i) => i + 6);

function formatHour(hour: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:00 ${period}`;
}

export default function AddAvailabilityScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation();
  const queryClient = useQueryClient();

  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [startHour, setStartHour] = useState(8);
  const [endHour, setEndHour] = useState(17);
  const [maxClients, setMaxClients] = useState(5);

  const createMutation = useMutation({
    mutationFn: async () => {
      const promises = selectedDays.map((dayOfWeek) =>
        apiRequest("POST", "/api/availability", {
          trainerId: user?.id,
          dayOfWeek,
          startHour,
          endHour,
          maxClients,
        })
      );
      await Promise.all(promises);
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/schedule"] });
      queryClient.invalidateQueries({ queryKey: ["/api/availability"] });
      Alert.alert("Success", "Availability added! You can add more or tap the X to close.");
      // Reset form for adding more availability
      setSelectedDays([]);
    },
    onError: (error: Error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", error.message || "Failed to add availability.");
    },
  });

  const toggleDay = (day: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSave = () => {
    if (selectedDays.length === 0) {
      Alert.alert("Select Days", "Please select at least one day.");
      return;
    }
    if (startHour >= endHour) {
      Alert.alert("Invalid Hours", "End time must be after start time.");
      return;
    }
    createMutation.mutate();
  };

  return (
    <ThemedView style={[styles.container, { paddingTop: headerHeight }]}>
      <ScrollView
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(400)}>
          <Card style={styles.sectionCard}>
            <ThemedText type="h4" style={styles.sectionTitle}>
              Select Days
            </ThemedText>
            <View style={styles.daysGrid}>
              {DAYS.map((day) => (
                <Pressable
                  key={day.value}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: selectedDays.includes(day.value)
                        ? theme.primary
                        : theme.backgroundSecondary,
                      borderColor: selectedDays.includes(day.value)
                        ? theme.primary
                        : isDark ? BrandColors.pink20 : theme.border,
                    },
                  ]}
                  onPress={() => toggleDay(day.value)}
                  testID={`button-day-${day.value}`}
                >
                  <ThemedText
                    type="small"
                    style={{
                      color: selectedDays.includes(day.value) ? BrandColors.creamWhite : theme.text,
                      fontWeight: "600",
                    }}
                  >
                    {day.label.slice(0, 3)}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <Card style={styles.sectionCard}>
            <ThemedText type="h4" style={styles.sectionTitle}>
              Working Hours
            </ThemedText>

            <View style={styles.timeRow}>
              <ThemedText type="body" style={{ color: theme.primary }}>Start Time</ThemedText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.timeScroll}
              >
                {HOURS.map((hour) => (
                  <Pressable
                    key={`start-${hour}`}
                    style={[
                      styles.timeChip,
                      {
                        backgroundColor:
                          startHour === hour ? theme.primary : theme.backgroundSecondary,
                        borderColor: startHour === hour ? theme.primary : isDark ? BrandColors.pink20 : theme.border,
                      },
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setStartHour(hour);
                    }}
                  >
                    <ThemedText
                      type="small"
                      style={{
                        color: startHour === hour ? BrandColors.creamWhite : theme.text,
                        fontWeight: "500",
                      }}
                    >
                      {formatHour(hour)}
                    </ThemedText>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <View style={[styles.timeRow, { borderTopColor: isDark ? BrandColors.pink20 : theme.border }]}>
              <ThemedText type="body" style={{ color: theme.primary }}>End Time</ThemedText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.timeScroll}
              >
                {HOURS.map((hour) => (
                  <Pressable
                    key={`end-${hour}`}
                    style={[
                      styles.timeChip,
                      {
                        backgroundColor:
                          endHour === hour ? theme.primary : theme.backgroundSecondary,
                        borderColor: endHour === hour ? theme.primary : isDark ? BrandColors.pink20 : theme.border,
                      },
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setEndHour(hour);
                    }}
                  >
                    <ThemedText
                      type="small"
                      style={{
                        color: endHour === hour ? BrandColors.creamWhite : theme.text,
                        fontWeight: "500",
                      }}
                    >
                      {formatHour(hour)}
                    </ThemedText>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(400)}>
          <Card style={styles.sectionCard}>
            <ThemedText type="h4" style={styles.sectionTitle}>
              Max Clients Per Hour
            </ThemedText>
            <View style={styles.clientsRow}>
              {[1, 2, 3, 4, 5, 6].map((num) => (
                <Pressable
                  key={num}
                  style={[
                    styles.clientChip,
                    {
                      backgroundColor:
                        maxClients === num ? theme.primary : theme.backgroundSecondary,
                      borderColor: maxClients === num ? theme.primary : isDark ? BrandColors.pink20 : theme.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setMaxClients(num);
                  }}
                  testID={`button-max-${num}`}
                >
                  <ThemedText
                    type="body"
                    style={{
                      color: maxClients === num ? BrandColors.creamWhite : theme.text,
                      fontWeight: "600",
                    }}
                  >
                    {num}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <Button
            onPress={handleSave}
            disabled={createMutation.isPending}
            style={styles.saveButton}
          >
            {createMutation.isPending ? (
              <ActivityIndicator color={BrandColors.creamWhite} size="small" />
            ) : (
              "Save Availability"
            )}
          </Button>
        </Animated.View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    gap: Spacing.lg,
  },
  sectionCard: {
    padding: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  dayChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  timeRow: {
    gap: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "transparent",
  },
  timeScroll: {
    gap: Spacing.sm,
  },
  timeChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.xs,
    borderWidth: 1,
  },
  clientsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  clientChip: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.xs,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  saveButton: {
    marginTop: Spacing.md,
  },
});
