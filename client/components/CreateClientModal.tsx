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
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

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
  const [selectedSlots, setSelectedSlots] = useState<TimeSlot[]>([]);
  const [error, setError] = useState("");

  const { data: availabilityData } = useQuery<Availability[]>({
    queryKey: [`/api/trainer/raw-availability/${user?.id}`],
    enabled: visible && !!user?.id,
  });

  const availability = availabilityData || [];

  const groupedAvailability = DAYS.map((dayName, dayIndex) => {
    const daySlots = availability.filter((a) => a.dayOfWeek === dayIndex);
    const hours: { hour: number; availabilityId: string }[] = [];
    
    daySlots.forEach((slot) => {
      for (let h = slot.startHour; h < slot.endHour; h++) {
        hours.push({ hour: h, availabilityId: slot.id });
      }
    });

    return {
      dayName,
      dayIndex,
      hours: hours.sort((a, b) => a.hour - b.hour),
    };
  }).filter((day) => day.hours.length > 0);

  const resetForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setSelectedSlots([]);
    setError("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const isSlotSelected = (dayOfWeek: number, hour: number) => {
    return selectedSlots.some((s) => s.dayOfWeek === dayOfWeek && s.hour === hour);
  };

  const toggleSlot = (dayOfWeek: number, hour: number, availabilityId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isSlotSelected(dayOfWeek, hour)) {
      setSelectedSlots(selectedSlots.filter((s) => !(s.dayOfWeek === dayOfWeek && s.hour === hour)));
    } else {
      setSelectedSlots([...selectedSlots, { dayOfWeek, hour, availabilityId }]);
    }
  };

  const createClientMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/trainer/create-client", {
        name,
        email,
        password,
        trainerId: user?.id,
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
              Schedule Sessions (Optional)
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.md }}>
              Select recurring weekly time slots for this client.
            </ThemedText>

            {groupedAvailability.length === 0 ? (
              <View style={styles.noAvailability}>
                <Feather name="calendar" size={24} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: "center" }}>
                  No availability set. Add your weekly schedule first from the Profile tab.
                </ThemedText>
              </View>
            ) : (
              groupedAvailability.map((day) => (
                <View key={day.dayIndex} style={styles.daySection}>
                  <ThemedText type="body" style={{ fontWeight: "600", marginBottom: Spacing.sm }}>
                    {day.dayName}
                  </ThemedText>
                  <View style={styles.hoursGrid}>
                    {day.hours.map(({ hour, availabilityId }) => {
                      const selected = isSlotSelected(day.dayIndex, hour);
                      return (
                        <Pressable
                          key={`${day.dayIndex}-${hour}`}
                          style={[
                            styles.hourChip,
                            {
                              backgroundColor: selected ? theme.primary : theme.backgroundRoot,
                              borderColor: selected ? theme.primary : theme.border,
                            },
                          ]}
                          onPress={() => toggleSlot(day.dayIndex, hour, availabilityId)}
                          testID={`slot-${day.dayIndex}-${hour}`}
                        >
                          <ThemedText
                            type="small"
                            style={{
                              color: selected ? BrandColors.creamWhite : theme.text,
                              fontWeight: selected ? "600" : "400",
                            }}
                          >
                            {formatHour(hour)}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))
            )}

            {selectedSlots.length > 0 ? (
              <View style={[styles.selectedCount, { backgroundColor: BrandColors.pink10 }]}>
                <Feather name="check-circle" size={16} color={theme.primary} />
                <ThemedText type="small" style={{ color: theme.primary }}>
                  {selectedSlots.length} session{selectedSlots.length !== 1 ? "s" : ""} selected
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
              createClientMutation.isPending && styles.buttonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={createClientMutation.isPending}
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
  noAvailability: {
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
  daySection: {
    marginBottom: Spacing.md,
  },
  hoursGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  hourChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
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
