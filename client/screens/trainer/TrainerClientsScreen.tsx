import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  TextInput,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { CreateClientModal } from "@/components/CreateClientModal";
import { EditClientModal } from "@/components/EditClientModal";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";

interface Client {
  id: string;
  name: string;
  email: string;
  totalSessions: number;
  sessionType: number;
}

function ClientCard({
  item,
  index,
  onContact,
  onEdit,
}: {
  item: Client;
  index: number;
  onContact: (email: string) => void;
  onEdit: (client: Client) => void;
}) {
  const { theme } = useTheme();

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).duration(400)}>
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onEdit(item);
        }}
        testID={`button-edit-client-${item.id}`}
      >
        <Card style={styles.clientCard}>
          <View style={styles.clientInfo}>
            <View style={[styles.avatar, { backgroundColor: BrandColors.pink20 }]}>
              <ThemedText type="h4" style={{ color: BrandColors.hotPink }}>
                {item.name.charAt(0).toUpperCase()}
              </ThemedText>
            </View>
            <View style={styles.clientDetails}>
              <View style={styles.clientNameRow}>
                <ThemedText type="body" style={{ fontWeight: "600" }}>
                  {item.name}
                </ThemedText>
                <View style={[styles.sessionTypeBadge, { backgroundColor: theme.primary + "25" }]}>
                  <ThemedText type="small" style={{ color: theme.primary, fontWeight: "700", fontSize: 11 }}>
                    {item.sessionType || 2}X
                  </ThemedText>
                </View>
              </View>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {item.totalSessions} {item.totalSessions === 1 ? "session" : "sessions"}
              </ThemedText>
            </View>
          </View>
          <View style={styles.actionButtons}>
            <Pressable
              style={[styles.actionButton, { backgroundColor: theme.backgroundDefault }]}
              onPress={(e) => {
                e.stopPropagation();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onEdit(item);
              }}
              testID={`button-schedule-${item.id}`}
            >
              <Feather name="calendar" size={18} color={theme.primary} />
            </Pressable>
            <Pressable
              style={[styles.actionButton, { backgroundColor: theme.primary }]}
              onPress={(e) => {
                e.stopPropagation();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onContact(item.email);
              }}
              testID={`button-contact-${item.id}`}
            >
              <Feather name="mail" size={18} color={BrandColors.creamWhite} />
            </Pressable>
          </View>
        </Card>
      </Pressable>
    </Animated.View>
  );
}

function EmptyState() {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <View style={[styles.emptyIcon, { backgroundColor: BrandColors.pink10 }]}>
        <Feather name="users" size={48} color={theme.primary} />
      </View>
      <ThemedText type="h3" style={styles.emptyTitle}>
        No Clients Yet
      </ThemedText>
      <ThemedText
        type="body"
        style={[styles.emptyText, { color: theme.textSecondary }]}
      >
        Once clients have registered, they'll appear here.
      </ThemedText>
    </View>
  );
}

export default function TrainerClientsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateClientModal, setShowCreateClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const { data: clientsData, refetch, isLoading } = useQuery<Client[]>({
    queryKey: ["/api/trainer/clients", user?.id],
    enabled: !!user?.id,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleContact = (email: string) => {
    Linking.openURL(`mailto:${email}`);
  };

  const clients = clientsData || [];
  const filteredClients = clients.filter((client) =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View
        style={[
          styles.searchContainer,
          {
            paddingTop: headerHeight + Spacing.md,
            backgroundColor: theme.backgroundRoot,
          },
        ]}
      >
        <View
          style={[
            styles.searchInputContainer,
            { 
              backgroundColor: theme.backgroundDefault,
              borderColor: isDark ? BrandColors.pink20 : theme.border,
            },
          ]}
        >
          <Feather name="search" size={18} color={theme.primary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search clients..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            testID="input-search-clients"
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery("")}>
              <Feather name="x" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          style={[styles.addButton, { backgroundColor: theme.primary }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setShowCreateClientModal(true);
          }}
          testID="button-add-client"
        >
          <Feather name="user-plus" size={20} color={BrandColors.creamWhite} />
        </Pressable>
      </View>

      <FlatList
        style={styles.list}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: tabBarHeight + Spacing.xl },
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        data={filteredClients}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <ClientCard 
            item={item} 
            index={index} 
            onContact={handleContact}
            onEdit={(client) => setEditingClient(client)}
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

      <CreateClientModal
        visible={showCreateClientModal}
        onClose={() => setShowCreateClientModal(false)}
      />

      <EditClientModal
        visible={!!editingClient}
        client={editingClient}
        onClose={() => setEditingClient(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
  },
  list: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  clientCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
  },
  clientInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  clientDetails: {
    gap: 2,
    flex: 1,
  },
  clientNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  sessionTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  contactButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["5xl"],
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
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
