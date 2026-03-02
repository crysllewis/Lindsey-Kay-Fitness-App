import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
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

interface CreateClientModalProps {
  visible: boolean;
  onClose: () => void;
}

interface Availability {
  id: string;
  dayOfWeek: number;
  startHour: number;
  endHour: number;
  maxClients: number;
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

export function CreateClientModal({ visible, onClose }: CreateClientModalProps) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sessionType, setSessionType] = useState<2 | 3>(2);
  const [selectedSlots, setSelectedSlots] = useState<TimeSlot[]>([]);
  const [error, setError] = useState("");
  const [pendingSlot, setPendingSlot] = useState<{ dayOfWeek: number; hour: number } | null>(null);

  const { data: availabilityData, refetch: refetchAvailability } = useQuery<Availability[]>({
    queryKey: [`/api/trainer/raw-availability/${user?.id}`],
    enabled: visible && !!user?.id,
  });

  const availability = availabilityData || [];

  const isHourAvailable = (dayOfWeek: number, hour: number): { available: boolean; availabilityId: string | null } => {
    for (const avail of availability) {
      if (avail.dayOfWeek === dayOfWeek && hour >= avail.startHour && hour < avail.endHour) {
        return { available: true, availabilityId: avail.id };
      }
    }
    return { available: false, availabilityId: null };
  };

  const resetForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setSessionType(2);
    setSelectedSlots([]);
    setError("");
    setPendingSlot(null);
  };

  const handleClose = () => {
    resetForm();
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
      setPendingSlot(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (err: Error) => {
      setError(err.message || "Failed to add availability");
      setPendingSlot(null);
    },
  });

  const handleSlotPress = (dayOfWeek: number, hour: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    if (isSlotSelected(dayOfWeek, hour)) {
      setSelectedSlots(selectedSlots.filter((s) => !(s.dayOfWeek === dayOfWeek && s.hour === hour)));
      return;
    }

    if (selectedSlots.length >= sessionType) {
      setError(`${sessionType}X clients can only have ${sessionType} sessions per week`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    const { available, availabilityId } = isHourAvailable(dayOfWeek, hour);
    
    if (available && availabilityId) {
      setSelectedSlots([...selectedSlots, { dayOfWeek, hour, availabilityId }]);
      setError("");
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

  const createClientMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/trainer/create-client", {
        name,
        email,
        password,
        trainerId: user?.id,
        sessionType,
        scheduledSlots: selectedSlots,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/schedule"] });
      handleClose();
    },
    onError: (err: Error) => {
      setError(err.message || "Failed to add client");
    },
  });

  const handleSubmit = () => {
    setError("");

    if (!name.trim()) {
      setError("Please enter a name");
      return;
    }
    if (!email.trim()) {
      setError("Please enter an email");
      return;
    }
    if (!password.trim()) {
      setError("Please enter a password");
      return;
    }
    if (password.length < 4) {
      setError("Password must be at least 4 characters");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    createClientMutation.mutate();
  };

  const newSlotsCount = selectedSlots.filter(s => s.isNewAvailability).length;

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
            testID="button-close-create-client"
          >
            <Feather name="x" size={24} color={theme.text} />
          </Pressable>
          <ThemedText type="h3" style={styles.headerTitle}>
            Add New Client
          </ThemedText>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <ThemedText
            type="body"
            style={[styles.description, { color: theme.textSecondary }]}
          >
            Create a new client account and optionally schedule their recurring sessions.
          </ThemedText>

          <Card style={styles.formCard}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.primary }]}>
              Client Information
            </ThemedText>
            <View style={styles.inputGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Full Name
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.backgroundRoot,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                value={name}
                onChangeText={setName}
                placeholder="Enter client's name"
                placeholderTextColor={theme.textSecondary}
                autoCapitalize="words"
                testID="input-client-name"
              />
            </View>

            <View style={styles.inputGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Email Address
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.backgroundRoot,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                value={email}
                onChangeText={setEmail}
                placeholder="Enter client's email"
                placeholderTextColor={theme.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                testID="input-client-email"
              />
            </View>

            <View style={styles.inputGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Password
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.backgroundRoot,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                value={password}
                onChangeText={setPassword}
                placeholder="Set initial password"
                placeholderTextColor={theme.textSecondary}
                secureTextEntry
                testID="input-client-password"
              />
            </View>
          </Card>

          <Card style={styles.formCard}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.primary }]}>
              Session Type
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.sm }}>
              How many sessions per week for this client?
            </ThemedText>
            <View style={styles.sessionTypeToggle}>
              <Pressable
                style={[
                  styles.sessionTypeOption,
                  {
                    backgroundColor: sessionType === 2 ? theme.primary : theme.backgroundRoot,
                    borderColor: sessionType === 2 ? theme.primary : theme.border,
                  },
                ]}
                onPress={() => {
                  setSessionType(2);
                  if (selectedSlots.length > 2) {
                    setSelectedSlots(selectedSlots.slice(0, 2));
                  }
                  setError("");
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                testID="button-session-type-2x"
              >
                <ThemedText
                  type="h4"
                  style={{
                    color: sessionType === 2 ? BrandColors.creamWhite : theme.text,
                    fontWeight: "700",
                  }}
                >
                  2X
                </ThemedText>
                <ThemedText
                  type="small"
                  style={{
                    color: sessionType === 2 ? BrandColors.creamWhite : theme.textSecondary,
                  }}
                >
                  per week
                </ThemedText>
              </Pressable>
              <Pressable
                style={[
                  styles.sessionTypeOption,
                  {
                    backgroundColor: sessionType === 3 ? theme.primary : theme.backgroundRoot,
                    borderColor: sessionType === 3 ? theme.primary : theme.border,
                  },
                ]}
                onPress={() => {
                  setSessionType(3);
                  setError("");
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                testID="button-session-type-3x"
              >
                <ThemedText
                  type="h4"
                  style={{
                    color: sessionType === 3 ? BrandColors.creamWhite : theme.text,
                    fontWeight: "700",
                  }}
                >
                  3X
                </ThemedText>
                <ThemedText
                  type="small"
                  style={{
                    color: sessionType === 3 ? BrandColors.creamWhite : theme.textSecondary,
                  }}
                >
                  per week
                </ThemedText>
              </Pressable>
            </View>
          </Card>

          <Card style={styles.formCard}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.primary }]}>
              Schedule Sessions
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.sm }}>
              Select {sessionType} recurring weekly time slots. Tap any slot - if it's not in your availability, you'll be prompted to add it.
            </ThemedText>

            {DAYS.slice(1, 6).map((dayName, idx) => {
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
                          testID={`slot-${dayIndex}-${hour}`}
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
            })}

            <View style={[styles.legendContainer, { borderTopColor: theme.border }]}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: theme.backgroundRoot, borderColor: theme.border }]} />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>Available</ThemedText>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: theme.backgroundDefault, borderColor: theme.border, borderStyle: "dashed" }]} />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>Not set</ThemedText>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: theme.primary }]} />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>Selected</ThemedText>
              </View>
            </View>

            {selectedSlots.length > 0 ? (
              <View style={[styles.selectedCount, { backgroundColor: BrandColors.pink10 }]}>
                <Feather name="check-circle" size={16} color={theme.primary} />
                <ThemedText type="small" style={{ color: theme.primary }}>
                  {selectedSlots.length} session{selectedSlots.length !== 1 ? "s" : ""} selected
                  {newSlotsCount > 0 ? ` (${newSlotsCount} new to calendar)` : ""}
                </ThemedText>
              </View>
            ) : null}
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
              { backgroundColor: theme.primary },
              (createClientMutation.isPending || addAvailabilityMutation.isPending) && styles.buttonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={createClientMutation.isPending || addAvailabilityMutation.isPending}
            testID="button-submit-create-client"
          >
            {createClientMutation.isPending ? (
              <ActivityIndicator color={BrandColors.creamWhite} />
            ) : (
              <>
                <Feather name="user-plus" size={20} color={BrandColors.creamWhite} />
                <ThemedText
                  type="body"
                  style={{ color: BrandColors.creamWhite, fontWeight: "600" }}
                >
                  Add Client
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
  description: {
    textAlign: "center",
    lineHeight: 22,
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
  inputGroup: {
    gap: Spacing.xs,
  },
  input: {
    height: 48,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
  },
  sessionTypeToggle: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  sessionTypeOption: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1.5,
    gap: 2,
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
  legendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.lg,
    paddingTop: Spacing.md,
    marginTop: Spacing.sm,
    borderTopWidth: 1,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  selectedCount: {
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
