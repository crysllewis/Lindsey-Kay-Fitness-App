import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  ActivityIndicator,
  FlatList,
  Platform,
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

interface TransferClientsModalProps {
  visible: boolean;
  onClose: () => void;
}

interface Trainer {
  id: string;
  name: string;
  email: string;
}

export function TransferClientsModal({ visible, onClose }: TransferClientsModalProps) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedTrainer, setSelectedTrainer] = useState<string | null>(null);

  const { data: trainersData, isLoading } = useQuery<Trainer[]>({
    queryKey: ["/api/trainers"],
    enabled: visible,
  });

  const trainers = (trainersData || []).filter(t => t.id !== user?.id);

  const transferMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/trainer/transfer-clients", {
        fromTrainerId: user?.id,
        toTrainerId: selectedTrainer,
      });
      return response.json();
    },
    onSuccess: (data) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/schedule"] });
      if (Platform.OS === "web") {
        window.alert(data.message || "All clients transferred successfully.");
      } else {
        Alert.alert("Transfer Complete", data.message || "All clients transferred successfully.");
      }
      handleClose();
    },
    onError: (err: Error) => {
      if (Platform.OS === "web") {
        window.alert(err.message || "Failed to transfer clients.");
      } else {
        Alert.alert("Error", err.message || "Failed to transfer clients.");
      }
    },
  });

  const handleClose = () => {
    setSelectedTrainer(null);
    onClose();
  };

  const handleTransfer = () => {
    if (!selectedTrainer) return;
    const trainer = trainers.find(t => t.id === selectedTrainer);
    const trainerName = trainer?.name || "the selected trainer";

    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        `Transfer ALL your clients to ${trainerName}? This will reassign every client and their future sessions.`
      );
      if (confirmed) {
        transferMutation.mutate();
      }
    } else {
      Alert.alert(
        "Transfer All Clients",
        `Transfer ALL your clients to ${trainerName}? This will reassign every client and their future sessions.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Transfer",
            style: "destructive",
            onPress: () => transferMutation.mutate(),
          },
        ]
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.modalContainer, { backgroundColor: theme.backgroundRoot }]}>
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
            testID="button-close-transfer"
          >
            <Feather name="x" size={24} color={theme.text} />
          </Pressable>
          <ThemedText type="h3" style={styles.headerTitle}>
            Transfer Clients
          </ThemedText>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.content}>
          <View style={[styles.warningBanner, { backgroundColor: theme.error + "15" }]}>
            <Feather name="alert-triangle" size={20} color={theme.error} />
            <ThemedText type="small" style={{ color: theme.error, flex: 1, lineHeight: 20 }}>
              This will transfer ALL your clients and their future sessions to the selected trainer. This action cannot be easily undone.
            </ThemedText>
          </View>

          <ThemedText type="body" style={{ color: theme.textSecondary, marginBottom: Spacing.md }}>
            Select the trainer to receive your clients:
          </ThemedText>

          {isLoading ? (
            <ActivityIndicator size="large" color={theme.primary} />
          ) : trainers.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Feather name="users" size={32} color={theme.textSecondary} />
              <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: "center" }}>
                No other trainers available for transfer.
              </ThemedText>
            </Card>
          ) : (
            <FlatList
              data={trainers}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    setSelectedTrainer(item.id);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  testID={`button-select-trainer-${item.id}`}
                >
                  <Card
                    style={[
                      styles.trainerCard,
                      selectedTrainer === item.id && {
                        borderColor: theme.primary,
                        borderWidth: 2,
                      },
                    ]}
                  >
                    <View style={[styles.trainerAvatar, { backgroundColor: BrandColors.pink20 }]}>
                      <ThemedText type="h4" style={{ color: BrandColors.hotPink }}>
                        {item.name.charAt(0).toUpperCase()}
                      </ThemedText>
                    </View>
                    <View style={styles.trainerInfo}>
                      <ThemedText type="body" style={{ fontWeight: "600" }}>
                        {item.name}
                      </ThemedText>
                      <ThemedText type="small" style={{ color: theme.textSecondary }}>
                        {item.email}
                      </ThemedText>
                    </View>
                    {selectedTrainer === item.id ? (
                      <Feather name="check-circle" size={24} color={theme.primary} />
                    ) : (
                      <View style={[styles.radioOuter, { borderColor: theme.border }]} />
                    )}
                  </Card>
                </Pressable>
              )}
              contentContainerStyle={{ gap: Spacing.sm }}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>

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
              styles.transferButton,
              {
                backgroundColor: selectedTrainer ? theme.error : theme.backgroundDefault,
              },
              transferMutation.isPending && styles.buttonDisabled,
            ]}
            onPress={handleTransfer}
            disabled={!selectedTrainer || transferMutation.isPending}
            testID="button-confirm-transfer"
          >
            {transferMutation.isPending ? (
              <ActivityIndicator color={BrandColors.creamWhite} />
            ) : (
              <>
                <Feather
                  name="arrow-right"
                  size={20}
                  color={selectedTrainer ? BrandColors.creamWhite : theme.textSecondary}
                />
                <ThemedText
                  type="body"
                  style={{
                    color: selectedTrainer ? BrandColors.creamWhite : theme.textSecondary,
                    fontWeight: "600",
                  }}
                >
                  Transfer All Clients
                </ThemedText>
              </>
            )}
          </Pressable>
        </View>
      </View>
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
    padding: Spacing.lg,
  },
  warningBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.lg,
  },
  emptyCard: {
    padding: Spacing["3xl"],
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
  trainerCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  trainerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  trainerInfo: {
    flex: 1,
    gap: 2,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
  },
  transferButton: {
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
