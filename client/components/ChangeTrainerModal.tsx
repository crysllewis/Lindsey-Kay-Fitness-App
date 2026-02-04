import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  FlatList,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";

interface Trainer {
  id: string;
  name: string;
  email: string;
}

interface ChangeTrainerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ChangeTrainerModal({ visible, onClose }: ChangeTrainerModalProps) {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  const { user, updateTrainer } = useAuth();
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrainerId, setSelectedTrainerId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      fetchTrainers();
      setSelectedTrainerId(user?.trainerId || null);
    }
  }, [visible, user?.trainerId]);

  const fetchTrainers = async () => {
    setLoading(true);
    try {
      const response = await fetch(new URL("/api/trainers", getApiUrl()).toString());
      const data = await response.json();
      setTrainers(data);
    } catch (error) {
      console.error("Failed to fetch trainers:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedTrainerId || selectedTrainerId === user?.trainerId) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      await updateTrainer(selectedTrainerId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (Platform.OS === "web") {
        window.alert("Trainer updated successfully!");
      } else {
        Alert.alert("Success", "Your trainer has been updated.");
      }
      onClose();
    } catch (error: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (Platform.OS === "web") {
        window.alert(error.message || "Failed to update trainer.");
      } else {
        Alert.alert("Error", error.message || "Failed to update trainer.");
      }
    } finally {
      setSaving(false);
    }
  };

  const renderTrainer = ({ item }: { item: Trainer }) => {
    const isSelected = selectedTrainerId === item.id;
    const isCurrent = user?.trainerId === item.id;

    return (
      <Pressable
        style={[
          styles.trainerItem,
          {
            backgroundColor: isSelected ? BrandColors.pink20 : "transparent",
            borderColor: isSelected ? theme.primary : isDark ? BrandColors.pink20 : theme.border,
          },
        ]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setSelectedTrainerId(item.id);
        }}
        testID={`button-trainer-${item.id}`}
      >
        <View style={[styles.avatar, { backgroundColor: BrandColors.pink20 }]}>
          <ThemedText type="body" style={{ color: BrandColors.hotPink, fontWeight: "700" }}>
            {item.name.charAt(0).toUpperCase()}
          </ThemedText>
        </View>
        <View style={styles.trainerInfo}>
          <ThemedText type="body" style={{ fontWeight: "600" }}>
            {item.name}
          </ThemedText>
          {isCurrent ? (
            <ThemedText type="small" style={{ color: theme.success }}>
              Current Trainer
            </ThemedText>
          ) : null}
        </View>
        {isSelected ? (
          <Feather name="check-circle" size={24} color={theme.primary} />
        ) : (
          <Feather name="circle" size={24} color={theme.textSecondary} />
        )}
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={[styles.overlay, { backgroundColor: "rgba(0,0,0,0.7)" }]}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: theme.backgroundRoot,
              paddingBottom: insets.bottom + Spacing.lg,
            },
          ]}
        >
          <View style={styles.header}>
            <ThemedText type="h3">Change Trainer</ThemedText>
            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              testID="button-close-trainer-modal"
            >
              <Feather name="x" size={24} color={theme.text} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : trainers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ThemedText type="body" style={{ color: theme.textSecondary }}>
                No trainers available
              </ThemedText>
            </View>
          ) : (
            <FlatList
              data={trainers}
              keyExtractor={(item) => item.id}
              renderItem={renderTrainer}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}

          <View style={styles.footer}>
            <Button
              onPress={handleSave}
              disabled={saving || !selectedTrainerId}
              style={styles.saveButton}
            >
              {saving ? (
                <ActivityIndicator color={BrandColors.creamWhite} size="small" />
              ) : (
                "Save Changes"
              )}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  container: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: "80%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.pink20,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  loadingContainer: {
    padding: Spacing["3xl"],
    alignItems: "center",
  },
  emptyContainer: {
    padding: Spacing["3xl"],
    alignItems: "center",
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  trainerItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  trainerInfo: {
    flex: 1,
    gap: 2,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  saveButton: {
    width: "100%",
  },
});
