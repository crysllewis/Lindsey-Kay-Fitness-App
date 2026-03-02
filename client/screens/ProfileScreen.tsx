import React, { useState } from "react";
import { View, StyleSheet, Pressable, Alert, Text, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { ChangeTrainerModal } from "@/components/ChangeTrainerModal";
import { TransferClientsModal } from "@/components/TransferClientsModal";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

interface MenuItemProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  color?: string;
  showChevron?: boolean;
}

function MenuItem({ icon, label, onPress, color, showChevron = true }: MenuItemProps) {
  const { theme, isDark } = useTheme();
  const textColor = color || theme.text;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.menuItem,
        { 
          backgroundColor: pressed 
            ? (isDark ? BrandColors.pink10 : theme.backgroundSecondary) 
            : "transparent" 
        },
      ]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <View style={styles.menuItemLeft}>
        <Feather name={icon} size={20} color={color || theme.primary} />
        <ThemedText type="body" style={{ color: textColor }}>
          {label}
        </ThemedText>
      </View>
      {showChevron ? (
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      ) : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const { user, logout } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [showChangeTrainerModal, setShowChangeTrainerModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  const handleLogout = async () => {
    if (Platform.OS === "web") {
      // Use window.confirm on web since Alert.alert doesn't work reliably
      const confirmed = window.confirm("Are you sure you want to log out?");
      if (confirmed) {
        await logout();
      }
    } else {
      Alert.alert("Log Out", "Are you sure you want to log out?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await logout();
          },
        },
      ]);
    }
  };

  const handleManageAvailability = () => {
    navigation.navigate("AddAvailability");
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.contentContainer,
        {
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
        },
      ]}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <Animated.View entering={FadeInDown.duration(400)}>
        <View style={styles.profileHeader}>
          <View style={[styles.avatarGlow, { shadowColor: BrandColors.hotPink }]}>
            <View style={[styles.avatar, { backgroundColor: BrandColors.pink20 }]}>
              <Text style={{ color: BrandColors.hotPink, fontSize: 48, fontFamily: "Outfit_700Bold" }}>
                {user?.name?.charAt(0).toUpperCase() || "U"}
              </Text>
            </View>
          </View>
          <ThemedText type="h2" style={styles.name}>
            {user?.name || "User"}
          </ThemedText>
          <View
            style={[
              styles.roleBadge,
              {
                backgroundColor:
                  user?.role === "trainer" ? BrandColors.pink20 : theme.success + "20",
                borderColor:
                  user?.role === "trainer" ? theme.primary : theme.success,
              },
            ]}
          >
            <ThemedText
              type="small"
              style={{
                color: user?.role === "trainer" ? theme.primary : theme.success,
                fontWeight: "600",
                textTransform: "capitalize",
              }}
            >
              {user?.role || "client"}
            </ThemedText>
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(100).duration(400)}>
        <Card style={styles.menuCard}>
          <ThemedText
            type="small"
            style={[styles.sectionTitle, { color: theme.primary }]}
          >
            Account
          </ThemedText>
          <MenuItem
            icon="user"
            label="Edit Profile"
            onPress={() => {}}
          />
          <MenuItem
            icon="bell"
            label="Notifications"
            onPress={() => {}}
          />
        </Card>
      </Animated.View>

      {user?.role === "trainer" ? (
        <Animated.View entering={FadeInDown.delay(150).duration(400)}>
          <Card style={styles.menuCard}>
            <ThemedText
              type="small"
              style={[styles.sectionTitle, { color: theme.primary }]}
            >
              Trainer Settings
            </ThemedText>
            <MenuItem
              icon="clock"
              label="Manage Availability"
              onPress={handleManageAvailability}
            />
            <MenuItem
              icon="arrow-right"
              label="Transfer All Clients"
              onPress={() => setShowTransferModal(true)}
              color={theme.error}
            />
          </Card>
        </Animated.View>
      ) : null}

      {user?.role === "client" ? (
        <Animated.View entering={FadeInDown.delay(150).duration(400)}>
          <Card style={styles.menuCard}>
            <ThemedText
              type="small"
              style={[styles.sectionTitle, { color: theme.primary }]}
            >
              Client Settings
            </ThemedText>
            <MenuItem
              icon="users"
              label="Change Trainer"
              onPress={() => setShowChangeTrainerModal(true)}
            />
          </Card>
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.delay(200).duration(400)}>
        <Card style={styles.menuCard}>
          <ThemedText
            type="small"
            style={[styles.sectionTitle, { color: theme.primary }]}
          >
            Support
          </ThemedText>
          <MenuItem
            icon="help-circle"
            label="Help Center"
            onPress={() => {}}
          />
          <MenuItem
            icon="message-circle"
            label="Contact Us"
            onPress={() => {}}
          />
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(250).duration(400)}>
        <Card style={styles.menuCard}>
          <MenuItem
            icon="log-out"
            label="Log Out"
            onPress={handleLogout}
            color={theme.error}
            showChevron={false}
          />
        </Card>
      </Animated.View>

      <ChangeTrainerModal
        visible={showChangeTrainerModal}
        onClose={() => setShowChangeTrainerModal(false)}
      />
      <TransferClientsModal
        visible={showTransferModal}
        onClose={() => setShowTransferModal(false)}
      />
    </KeyboardAwareScrollViewCompat>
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
  profileHeader: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  avatarGlow: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  name: {
    marginBottom: Spacing.sm,
  },
  roleBadge: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  menuCard: {
    padding: 0,
    overflow: "hidden",
  },
  sectionTitle: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
});
