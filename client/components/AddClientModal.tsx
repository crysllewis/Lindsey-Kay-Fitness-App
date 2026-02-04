import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  FlatList,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";

interface Client {
  id: string;
  name: string;
  email: string;
}

interface AddClientModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectClient: (client: Client) => void;
  slotInfo: {
    dayName: string;
    hour: number;
    currentClients: string[];
  } | null;
}

function formatHour(hour: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:00 ${period}`;
}

export function AddClientModal({
  visible,
  onClose,
  onSelectClient,
  slotInfo,
}: AddClientModalProps) {
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: clientsData, isLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    enabled: visible,
  });

  const clients = clientsData || [];
  const filteredClients = clients.filter((client) => {
    const matchesSearch =
      client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.email.toLowerCase().includes(searchQuery.toLowerCase());
    const notAlreadyAdded = !slotInfo?.currentClients.includes(client.id);
    return matchesSearch && notAlreadyAdded;
  });

  const handleSelectClient = (client: Client) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSelectClient(client);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.header}>
            <View>
              <ThemedText type="h4">Add Client</ThemedText>
              {slotInfo ? (
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  {slotInfo.dayName} at {formatHour(slotInfo.hour)}
                </ThemedText>
              ) : null}
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onClose();
              }}
              style={styles.closeButton}
              testID="button-close-modal"
            >
              <Feather name="x" size={24} color={theme.text} />
            </Pressable>
          </View>

          <View style={[styles.searchContainer, { backgroundColor: theme.backgroundRoot }]}>
            <Feather name="search" size={18} color={theme.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search clients..."
              placeholderTextColor={theme.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              testID="input-search-clients"
            />
            {searchQuery.length > 0 ? (
              <Pressable onPress={() => setSearchQuery("")}>
                <Feather name="x-circle" size={18} color={theme.textSecondary} />
              </Pressable>
            ) : null}
          </View>

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : filteredClients.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Feather name="users" size={48} color={theme.textSecondary} />
              <ThemedText
                type="body"
                style={[styles.emptyText, { color: theme.textSecondary }]}
              >
                {clients.length === 0
                  ? "No clients registered yet"
                  : "No matching clients found"}
              </ThemedText>
            </View>
          ) : (
            <FlatList
              data={filteredClients}
              keyExtractor={(item) => item.id}
              style={styles.clientList}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.clientItem, { borderBottomColor: theme.border }]}
                  onPress={() => handleSelectClient(item)}
                  testID={`button-select-client-${item.id}`}
                >
                  <View style={[styles.avatar, { backgroundColor: BrandColors.pink20 }]}>
                    <ThemedText type="body" style={{ color: BrandColors.hotPink, fontWeight: "700" }}>
                      {item.name.charAt(0).toUpperCase()}
                    </ThemedText>
                  </View>
                  <View style={styles.clientInfo}>
                    <ThemedText type="body" style={{ fontWeight: "600" }}>
                      {item.name}
                    </ThemedText>
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>
                      {item.email}
                    </ThemedText>
                  </View>
                  <Feather name="plus-circle" size={24} color={theme.primary} />
                </Pressable>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    maxHeight: "80%",
    paddingBottom: Spacing["3xl"],
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: Spacing.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: Spacing.xs,
  },
  loadingContainer: {
    padding: Spacing["4xl"],
    alignItems: "center",
  },
  emptyContainer: {
    padding: Spacing["4xl"],
    alignItems: "center",
    gap: Spacing.md,
  },
  emptyText: {
    textAlign: "center",
  },
  clientList: {
    marginTop: Spacing.md,
  },
  clientItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    gap: Spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  clientInfo: {
    flex: 1,
    gap: 2,
  },
});
