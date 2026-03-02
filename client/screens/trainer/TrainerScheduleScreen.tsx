import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Image,
  Alert,
  Modal,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { AddClientModal } from "@/components/AddClientModal";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/query-client";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

interface SlotClient {
  id: string;
  name: string;
  sessionId: string;
}

interface TimeSlot {
  id: string;
  hour: number;
  clients: SlotClient[];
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

interface ScheduleCardProps {
  item: DaySchedule;
  index: number;
  onSlotPress: (slot: TimeSlot, dayName: string) => void;
}

function ScheduleCard({ item, index, onSlotPress }: ScheduleCardProps) {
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
        {item.slots.map((slot) => {
          const isFull = slot.clients.length >= slot.maxClients;
          return (
            <Pressable
              key={slot.id}
              style={[styles.slotRow, { borderTopColor: isDark ? BrandColors.pink20 : theme.border }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onSlotPress(slot, item.dayName);
              }}
              testID={`slot-${item.dayName}-${slot.hour}`}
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
                <View style={styles.slotActions}>
                  {!isFull ? (
                    <View style={[styles.addClientHint, { backgroundColor: BrandColors.pink20 }]}>
                      <Feather name="user-plus" size={14} color={theme.primary} />
                    </View>
                  ) : null}
                  <View
                    style={[
                      styles.capacityBadge,
                      {
                        backgroundColor: isFull ? theme.error + "30" : theme.success + "30",
                      },
                    ]}
                  >
                    <ThemedText
                      type="small"
                      style={{
                        color: isFull ? theme.error : theme.success,
                        fontWeight: "700",
                      }}
                    >
                      {slot.clients.length}/{slot.maxClients}
                    </ThemedText>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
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

interface SelectedSlot {
  slot: TimeSlot;
  dayName: string;
  dayOfWeek: number;
}

function getNextDateForDay(dayOfWeek: number): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayDay = today.getDay();
  const daysUntil = (dayOfWeek - todayDay + 7) % 7;
  const nextDate = new Date(today);
  nextDate.setDate(today.getDate() + (daysUntil === 0 ? 0 : daysUntil));
  return nextDate;
}

export default function TrainerScheduleScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [addClientVisible, setAddClientVisible] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlot | null>(null);
  const [removingSessionId, setRemovingSessionId] = useState<string | null>(null);

  const { data: scheduleData, refetch, isLoading } = useQuery<DaySchedule[]>({
    queryKey: ["/api/trainer/schedule", user?.id],
    enabled: !!user?.id,
  });

  const invalidateSchedule = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/trainer/schedule"] });
    queryClient.invalidateQueries({ queryKey: ["/api/trainer/clients"] });
    queryClient.invalidateQueries({ queryKey: ["/api/availability"] });
  };

  const addClientMutation = useMutation({
    mutationFn: async ({ clientId, date, startHour }: { clientId: string; date: Date; startHour: number }) => {
      await apiRequest("POST", "/api/sessions", {
        trainerId: user?.id,
        clientId,
        date: date.toISOString(),
        startHour,
        bookedBy: "trainer",
      });
    },
    onSuccess: async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      invalidateSchedule();
      setAddClientVisible(false);
      await refetch();
      if (selectedSlot) {
        const freshSchedule = queryClient.getQueryData<DaySchedule[]>(["/api/trainer/schedule", user?.id]);
        if (freshSchedule) {
          const day = freshSchedule.find((d) => d.dayName === selectedSlot.dayName);
          const updatedSlot = day?.slots.find((s) => s.hour === selectedSlot.slot.hour);
          if (updatedSlot) {
            setSelectedSlot({ ...selectedSlot, slot: updatedSlot });
          }
        }
      }
    },
    onError: (error: any) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (Platform.OS === "web") {
        window.alert(error.message || "Failed to add client to session");
      } else {
        Alert.alert("Error", error.message || "Failed to add client to session");
      }
    },
  });

  const removeClientMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      setRemovingSessionId(sessionId);
      await apiRequest("DELETE", `/api/sessions/${sessionId}`);
    },
    onSuccess: async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setRemovingSessionId(null);
      invalidateSchedule();
      await refetch();
      if (selectedSlot) {
        const freshSchedule = queryClient.getQueryData<DaySchedule[]>(["/api/trainer/schedule", user?.id]);
        if (freshSchedule) {
          const day = freshSchedule.find((d) => d.dayName === selectedSlot.dayName);
          const updatedSlot = day?.slots.find((s) => s.hour === selectedSlot.slot.hour);
          if (updatedSlot) {
            setSelectedSlot({ ...selectedSlot, slot: updatedSlot });
          } else {
            setDetailsVisible(false);
            setSelectedSlot(null);
          }
        }
      }
    },
    onError: (error: any) => {
      setRemovingSessionId(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (Platform.OS === "web") {
        window.alert(error.message || "Failed to remove client");
      } else {
        Alert.alert("Error", error.message || "Failed to remove client");
      }
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleSlotPress = (slot: TimeSlot, dayName: string) => {
    const dayIndex = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].indexOf(dayName);
    setSelectedSlot({ slot, dayName, dayOfWeek: dayIndex });
    setDetailsVisible(true);
  };

  const handleAddClientFromDetails = () => {
    setDetailsVisible(false);
    setAddClientVisible(true);
  };

  const handleSelectClient = (client: { id: string; name: string }) => {
    if (!selectedSlot) return;
    const date = getNextDateForDay(selectedSlot.dayOfWeek);
    addClientMutation.mutate({
      clientId: client.id,
      date,
      startHour: selectedSlot.slot.hour,
    });
  };

  const handleRemoveClient = (client: SlotClient) => {
    const confirmRemove = () => {
      removeClientMutation.mutate(client.sessionId);
    };

    if (Platform.OS === "web") {
      const confirmed = window.confirm(`Remove ${client.name} from this session?`);
      if (confirmed) confirmRemove();
    } else {
      Alert.alert(
        "Remove Client",
        `Remove ${client.name} from this session?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Remove", style: "destructive", onPress: confirmRemove },
        ]
      );
    }
  };

  const closeDetails = () => {
    setDetailsVisible(false);
    setSelectedSlot(null);
  };

  const schedule = scheduleData || [];
  const isFull = selectedSlot ? selectedSlot.slot.clients.length >= selectedSlot.slot.maxClients : false;

  return (
    <>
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
        renderItem={({ item, index }) => (
          <ScheduleCard item={item} index={index} onSlotPress={handleSlotPress} />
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

      <Modal
        visible={detailsVisible}
        animationType="slide"
        transparent
        onRequestClose={closeDetails}
      >
        <View style={styles.overlay}>
          <View style={[styles.detailsContainer, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.detailsHeader}>
              <View>
                <ThemedText type="h4">Session Details</ThemedText>
                {selectedSlot ? (
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    {selectedSlot.dayName} at {formatHour(selectedSlot.slot.hour)}
                  </ThemedText>
                ) : null}
              </View>
              <Pressable
                onPress={closeDetails}
                style={styles.detailsCloseButton}
                testID="button-close-details"
              >
                <Feather name="x" size={24} color={theme.text} />
              </Pressable>
            </View>

            <View style={styles.detailsCapacity}>
              <View
                style={[
                  styles.capacityBadge,
                  {
                    backgroundColor: isFull ? theme.error + "30" : theme.success + "30",
                  },
                ]}
              >
                <ThemedText
                  type="small"
                  style={{
                    color: isFull ? theme.error : theme.success,
                    fontWeight: "700",
                  }}
                >
                  {selectedSlot?.slot.clients.length || 0}/{selectedSlot?.slot.maxClients || 4} Clients
                </ThemedText>
              </View>
            </View>

            {selectedSlot?.slot.clients.length === 0 ? (
              <View style={styles.noClientsContainer}>
                <Feather name="users" size={32} color={theme.textSecondary} />
                <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: "center" }}>
                  No clients booked for this session yet
                </ThemedText>
              </View>
            ) : (
              <View style={styles.clientsList}>
                {selectedSlot?.slot.clients.map((client) => (
                  <View
                    key={client.sessionId}
                    style={[styles.clientRow, { borderBottomColor: theme.border }]}
                  >
                    <View style={[styles.detailsAvatar, { backgroundColor: BrandColors.pink20 }]}>
                      <ThemedText type="body" style={{ color: BrandColors.hotPink, fontWeight: "700" }}>
                        {client.name.charAt(0).toUpperCase()}
                      </ThemedText>
                    </View>
                    <ThemedText type="body" style={{ flex: 1, fontWeight: "500" }}>
                      {client.name}
                    </ThemedText>
                    <Pressable
                      onPress={() => handleRemoveClient(client)}
                      style={[styles.removeButton, { backgroundColor: theme.error + "20" }]}
                      disabled={removeClientMutation.isPending}
                      testID={`button-remove-client-${client.id}`}
                    >
                      {removingSessionId === client.sessionId ? (
                        <ActivityIndicator size="small" color={theme.error} />
                      ) : (
                        <Feather name="user-minus" size={16} color={theme.error} />
                      )}
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {!isFull ? (
              <Pressable
                style={[styles.addClientButton, { backgroundColor: theme.primary }]}
                onPress={handleAddClientFromDetails}
                testID="button-add-client-to-slot"
              >
                <Feather name="user-plus" size={18} color={BrandColors.creamWhite} />
                <ThemedText type="body" style={{ color: BrandColors.creamWhite, fontWeight: "600" }}>
                  Add Client
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>

      <AddClientModal
        visible={addClientVisible}
        onClose={() => {
          setAddClientVisible(false);
          setDetailsVisible(true);
        }}
        onSelectClient={handleSelectClient}
        slotInfo={
          selectedSlot
            ? {
                dayName: selectedSlot.dayName,
                hour: selectedSlot.slot.hour,
                currentClients: selectedSlot.slot.clients.map((c) => c.id),
              }
            : null
        }
      />
    </>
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
    flex: 1,
    justifyContent: "flex-end",
  },
  clientNames: {
    flexDirection: "row",
    flexWrap: "wrap",
    maxWidth: 120,
  },
  slotActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  addClientHint: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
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
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "flex-end",
  },
  detailsContainer: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    maxHeight: "70%",
    paddingBottom: Spacing["3xl"],
  },
  detailsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  detailsCloseButton: {
    padding: Spacing.xs,
  },
  detailsCapacity: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  noClientsContainer: {
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing["3xl"],
    paddingHorizontal: Spacing.xl,
  },
  clientsList: {
    paddingHorizontal: Spacing.lg,
  },
  clientRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.md,
  },
  detailsAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  removeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  addClientButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    height: 48,
    borderRadius: BorderRadius.md,
  },
});
