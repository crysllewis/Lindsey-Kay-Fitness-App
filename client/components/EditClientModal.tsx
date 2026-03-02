import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/query-client";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";

interface Client {
  id: string;
  name: string;
  email: string;
  sessionType?: number;
}

interface EditClientModalProps {
  visible: boolean;
  client: Client | null;
  onClose: () => void;
}

interface Availability {
  id: string;
  dayOfWeek: number;
  startHour: number;
  endHour: number;
  maxClients: number;
}

interface ClientSession {
  id: string;
  dayOfWeek: number;
  startHour: number;
}

interface TimeSlot {
  dayOfWeek: number;
  hour: number;
  availabilityId: string;
  isNewAvailability?: boolean;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WORKING_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

function formatHour(hour: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:00 ${period}`;
}

export function EditClientModal({ visible, client, onClose }: EditClientModalProps) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedSlots, setSelectedSlots] = useState<TimeSlot[]>([]);
  const [initialSlots, setInitialSlots] = useState<TimeSlot[]>([]);
  const [error, setError] = useState("");
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editSessionType, setEditSessionType] = useState<number>(2);

  const { data: availabilityData, refetch: refetchAvailability } = useQuery<Availability[]>({
    queryKey: [`/api/trainer/raw-availability/${user?.id}`],
    enabled: visible && !!user?.id,
  });

  const { data: clientSessionsData, isLoading: sessionsLoading } = useQuery<ClientSession[]>({
    queryKey: [`/api/client/recurring-sessions/${client?.id}`],
    enabled: visible && !!client?.id,
  });

  const availability = availabilityData || [];
  const clientSessions = clientSessionsData || [];

  useEffect(() => {
    if (client) {
      setEditName(client.name);
      setEditEmail(client.email);
      setEditSessionType(client.sessionType || 2);
    }
  }, [client]);

  useEffect(() => {
    if (clientSessions.length > 0 && availability.length > 0) {
      const slots: TimeSlot[] = clientSessions.map((session) => {
        const avail = availability.find(
          (a) => a.dayOfWeek === session.dayOfWeek && session.startHour >= a.startHour && session.startHour < a.endHour
        );
        return {
          dayOfWeek: session.dayOfWeek,
          hour: session.startHour,
          availabilityId: avail?.id || "",
        };
      });
      setSelectedSlots(slots);
      setInitialSlots(slots);
    } else if (clientSessions.length === 0) {
      setSelectedSlots([]);
      setInitialSlots([]);
    }
  }, [clientSessions, availability]);

  const isHourAvailable = (dayOfWeek: number, hour: number): { available: boolean; availabilityId: string | null } => {
    for (const avail of availability) {
      if (avail.dayOfWeek === dayOfWeek && hour >= avail.startHour && hour < avail.endHour) {
        return { available: true, availabilityId: avail.id };
      }
    }
    return { available: false, availabilityId: null };
  };

  const handleClose = () => {
    setError("");
    onClose();
  };

  const isSlotSelected = (dayOfWeek: number, hour: number) => {
    return selectedSlots.some((s) => s.dayOfWeek === dayOfWeek && s.hour === hour);
  };

  const addAvailabilityMutation = useMutation({
    mutationFn: async ({ dayOfWeek, hour }: { dayOfWeek: number; hour: number }) => {
      const response = await apiRequest("POST", "/api/availability", {
        trainerId: user?.id,
        dayOfWeek,
        startHour: hour,
        endHour: hour + 1,
        maxClients: 4,
      });
      return response.json();
    },
    onSuccess: async (newAvail, { dayOfWeek, hour }) => {
      await refetchAvailability();
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/schedule"] });
      setSelectedSlots([...selectedSlots, { 
        dayOfWeek, 
        hour, 
        availabilityId: newAvail.id,
        isNewAvailability: true 
      }]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (err: Error) => {
      setError(err.message || "Failed to add availability");
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("PATCH", `/api/trainer/update-client/${client?.id}`, {
        name: editName.trim(),
        email: editEmail.trim(),
        sessionType: editSessionType,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/clients"] });
    },
    onError: (err: Error) => {
      setError(err.message || "Failed to update client details");
    },
  });

  const handleSlotPress = (dayOfWeek: number, hour: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    if (isSlotSelected(dayOfWeek, hour)) {
      setSelectedSlots(selectedSlots.filter((s) => !(s.dayOfWeek === dayOfWeek && s.hour === hour)));
      return;
    }

    const { available, availabilityId } = isHourAvailable(dayOfWeek, hour);
    
    if (available && availabilityId) {
      setSelectedSlots([...selectedSlots, { dayOfWeek, hour, availabilityId }]);
    } else {
      const dayName = DAYS[dayOfWeek];
      const timeStr = formatHour(hour);
      
      if (Platform.OS === "web") {
        const confirmed = window.confirm(
          `${dayName} at ${timeStr} is not in your availability.\n\nWould you like to add it to your schedule?`
        );
        if (confirmed) {
          addAvailabilityMutation.mutate({ dayOfWeek, hour });
        }
      } else {
        Alert.alert(
          "Add to Availability?",
          `${dayName} at ${timeStr} is not currently in your availability schedule.\n\nWould you like to add this time slot to your weekly availability?`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Add & Select",
              onPress: () => {
                addAvailabilityMutation.mutate({ dayOfWeek, hour });
              },
            },
          ]
        );
      }
    }
  };

  const updateSessionsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("PUT", `/api/client/${client?.id}/recurring-sessions`, {
        trainerId: user?.id,
        slots: selectedSlots,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/schedule"] });
      queryClient.invalidateQueries({ queryKey: [`/api/client/recurring-sessions/${client?.id}`] });
      handleClose();
    },
    onError: (err: Error) => {
      setError(err.message || "Failed to update sessions");
    },
  });

  const handleSave = async () => {
    setError("");
    if (!editName.trim()) {
      setError("Name is required");
      return;
    }
    if (!editEmail.trim()) {
      setError("Email is required");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (hasDetailsChanged) {
      await updateClientMutation.mutateAsync();
    }
    if (hasScheduleChanges) {
      updateSessionsMutation.mutate();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/clients"] });
      handleClose();
    }
  };

  const hasDetailsChanged = 
    editName.trim() !== (client?.name || "") || 
    editEmail.trim() !== (client?.email || "") || 
    editSessionType !== (client?.sessionType || 2);

  const hasScheduleChanges = JSON.stringify(selectedSlots.sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.hour - b.hour)) !== 
                     JSON.stringify(initialSlots.sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.hour - b.hour));

  const hasChanges = hasDetailsChanged || hasScheduleChanges;

  const addedSlots = selectedSlots.filter(
    (s) => !initialSlots.some((i) => i.dayOfWeek === s.dayOfWeek && i.hour === s.hour)
  );
  const removedSlots = initialSlots.filter(
    (i) => !selectedSlots.some((s) => s.dayOfWeek === i.dayOfWeek && s.hour === i.hour)
  );

  if (!client) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={[styles.modalContainer, { backgroundColor: theme.backgroundRoot }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + Spacing.md,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <Pressable
            onPress={handleClose}
            style={styles.closeButton}
            testID="button-close-edit-client"
          >
            <Feather name="x" size={24} color={theme.text} />
          </Pressable>
          <ThemedText type="h3" style={styles.headerTitle}>
            Edit Client
          </ThemedText>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Card style={styles.formCard}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.primary }]}>
              Client Details
            </ThemedText>

            <View style={styles.fieldGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: 4 }}>
                Name
              </ThemedText>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    color: theme.text,
                    backgroundColor: theme.backgroundDefault,
                    borderColor: theme.border,
                  },
                ]}
                value={editName}
                onChangeText={setEditName}
                placeholder="Client name"
                placeholderTextColor={theme.textSecondary}
                testID="input-edit-client-name"
              />
            </View>

            <View style={styles.fieldGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: 4 }}>
                Email
              </ThemedText>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    color: theme.text,
                    backgroundColor: theme.backgroundDefault,
                    borderColor: theme.border,
                  },
                ]}
                value={editEmail}
                onChangeText={setEditEmail}
                placeholder="Client email"
                placeholderTextColor={theme.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                testID="input-edit-client-email"
              />
            </View>

            <View style={styles.fieldGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: 4 }}>
                Sessions Per Week
              </ThemedText>
              <View style={styles.sessionTypeRow}>
                <Pressable
                  style={[
                    styles.sessionTypeButton,
                    {
                      backgroundColor: editSessionType === 2 ? theme.primary : theme.backgroundDefault,
                      borderColor: editSessionType === 2 ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => {
                    setEditSessionType(2);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  testID="button-session-type-2x"
                >
                  <ThemedText
                    type="body"
                    style={{
                      color: editSessionType === 2 ? BrandColors.creamWhite : theme.text,
                      fontWeight: "600",
                    }}
                  >
                    2X / week
                  </ThemedText>
                </Pressable>
                <Pressable
                  style={[
                    styles.sessionTypeButton,
                    {
                      backgroundColor: editSessionType === 3 ? theme.primary : theme.backgroundDefault,
                      borderColor: editSessionType === 3 ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => {
                    setEditSessionType(3);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  testID="button-session-type-3x"
                >
                  <ThemedText
                    type="body"
                    style={{
                      color: editSessionType === 3 ? BrandColors.creamWhite : theme.text,
                      fontWeight: "600",
                    }}
                  >
                    3X / week
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </Card>

          <Card style={styles.formCard}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.primary }]}>
              Weekly Schedule
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.sm }}>
              Select or deselect time slots to update this client's recurring sessions.
            </ThemedText>

            {sessionsLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.primary} />
              </View>
            ) : (
              DAYS.slice(1, 6).map((dayName, idx) => {
                const dayIndex = idx + 1;
                return (
                  <View key={dayIndex} style={styles.daySection}>
                    <ThemedText type="body" style={{ fontWeight: "600", marginBottom: Spacing.sm }}>
                      {dayName}
                    </ThemedText>
                    <View style={styles.hoursGrid}>
                      {WORKING_HOURS.map((hour) => {
                        const selected = isSlotSelected(dayIndex, hour);
                        const { available } = isHourAvailable(dayIndex, hour);
                        
                        return (
                          <Pressable
                            key={`${dayIndex}-${hour}`}
                            style={[
                              styles.hourChip,
                              {
                                backgroundColor: selected 
                                  ? theme.primary 
                                  : available 
                                    ? theme.backgroundRoot 
                                    : theme.backgroundDefault,
                                borderColor: selected 
                                  ? theme.primary 
                                  : available 
                                    ? theme.border 
                                    : theme.border,
                                borderStyle: available ? "solid" : "dashed",
                              },
                            ]}
                            onPress={() => handleSlotPress(dayIndex, hour)}
                            testID={`edit-slot-${dayIndex}-${hour}`}
                          >
                            <View style={styles.hourChipContent} pointerEvents="none">
                              <ThemedText
                                type="small"
                                style={{
                                  color: selected 
                                    ? BrandColors.creamWhite 
                                    : available 
                                      ? theme.text 
                                      : theme.textSecondary,
                                  fontWeight: selected ? "600" : "400",
                                }}
                              >
                                {formatHour(hour)}
                              </ThemedText>
                              {!available && !selected ? (
                                <Feather name="plus" size={10} color={theme.textSecondary} />
                              ) : null}
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              })
            )}

            {hasChanges ? (
              <View style={[styles.changesContainer, { backgroundColor: BrandColors.pink10 }]}>
                <Feather name="edit-2" size={16} color={theme.primary} />
                <View style={{ flex: 1 }}>
                  {addedSlots.length > 0 ? (
                    <ThemedText type="small" style={{ color: theme.primary }}>
                      Adding {addedSlots.length} session{addedSlots.length !== 1 ? "s" : ""}
                    </ThemedText>
                  ) : null}
                  {removedSlots.length > 0 ? (
                    <ThemedText type="small" style={{ color: theme.error }}>
                      Removing {removedSlots.length} session{removedSlots.length !== 1 ? "s" : ""}
                    </ThemedText>
                  ) : null}
                </View>
              </View>
            ) : (
              <View style={[styles.changesContainer, { backgroundColor: theme.backgroundDefault }]}>
                <Feather name="check-circle" size={16} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  {selectedSlots.length} recurring session{selectedSlots.length !== 1 ? "s" : ""} scheduled
                </ThemedText>
              </View>
            )}
          </Card>

          {error ? (
            <View style={[styles.errorContainer, { backgroundColor: `${theme.error}20` }]}>
              <Feather name="alert-circle" size={16} color={theme.error} />
              <ThemedText type="small" style={{ color: theme.error, flex: 1 }}>
                {error}
              </ThemedText>
            </View>
          ) : null}
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              paddingBottom: insets.bottom + Spacing.lg,
              borderTopColor: theme.border,
            },
          ]}
        >
          <Pressable
            style={[
              styles.submitButton,
              { backgroundColor: hasChanges ? theme.primary : theme.backgroundDefault },
              (updateSessionsMutation.isPending || addAvailabilityMutation.isPending || updateClientMutation.isPending) && styles.buttonDisabled,
            ]}
            onPress={handleSave}
            disabled={!hasChanges || updateSessionsMutation.isPending || addAvailabilityMutation.isPending || updateClientMutation.isPending}
            testID="button-save-client-schedule"
          >
            {updateSessionsMutation.isPending ? (
              <ActivityIndicator color={BrandColors.creamWhite} />
            ) : (
              <>
                <Feather 
                  name="check" 
                  size={20} 
                  color={hasChanges ? BrandColors.creamWhite : theme.textSecondary} 
                />
                <ThemedText
                  type="body"
                  style={{ 
                    color: hasChanges ? BrandColors.creamWhite : theme.textSecondary, 
                    fontWeight: "600" 
                  }}
                >
                  Save Changes
                </ThemedText>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    textAlign: "center",
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  fieldGroup: {
    gap: 2,
  },
  textInput: {
    height: 48,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
  },
  sessionTypeRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  sessionTypeButton: {
    flex: 1,
    height: 48,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  formCard: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  sectionLabel: {
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  loadingContainer: {
    padding: Spacing["4xl"],
    alignItems: "center",
  },
  daySection: {
    marginBottom: Spacing.md,
  },
  hoursGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  hourChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
    borderWidth: 1,
  },
  hourChipContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  changesContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    height: 52,
    borderRadius: BorderRadius.md,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
