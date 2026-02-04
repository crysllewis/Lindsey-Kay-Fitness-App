import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet } from "react-native";

import TrainerScheduleScreen from "@/screens/trainer/TrainerScheduleScreen";
import TrainerRequestsScreen from "@/screens/trainer/TrainerRequestsScreen";
import TrainerClientsScreen from "@/screens/trainer/TrainerClientsScreen";
import ProfileScreen from "@/screens/ProfileScreen";
import { HeaderTitle } from "@/components/HeaderTitle";
import { useTheme } from "@/hooks/useTheme";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { BrandColors } from "@/constants/theme";

export type TrainerTabParamList = {
  ScheduleTab: undefined;
  RequestsTab: undefined;
  ClientsTab: undefined;
  ProfileTab: undefined;
};

const Tab = createBottomTabNavigator<TrainerTabParamList>();

export default function TrainerTabNavigator() {
  const { theme, isDark } = useTheme();
  const screenOptions = useScreenOptions();

  return (
    <Tab.Navigator
      initialRouteName="ScheduleTab"
      screenOptions={{
        ...screenOptions,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: Platform.select({
            ios: "transparent",
            android: theme.backgroundRoot,
            web: theme.backgroundRoot,
          }),
          borderTopWidth: isDark ? 1 : 0,
          borderTopColor: BrandColors.pink20,
          elevation: 0,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={80}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          ) : null,
      }}
    >
      <Tab.Screen
        name="ScheduleTab"
        component={TrainerScheduleScreen}
        options={{
          title: "Schedule",
          headerTitle: () => <HeaderTitle title="My Schedule" />,
          tabBarIcon: ({ color, size }) => (
            <Feather name="calendar" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="RequestsTab"
        component={TrainerRequestsScreen}
        options={{
          title: "Requests",
          headerTitle: "Session Requests",
          tabBarIcon: ({ color, size }) => (
            <Feather name="bell" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="ClientsTab"
        component={TrainerClientsScreen}
        options={{
          title: "Clients",
          headerTitle: "Clients",
          tabBarIcon: ({ color, size }) => (
            <Feather name="users" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: "Profile",
          headerTitle: "Profile",
          tabBarIcon: ({ color, size }) => (
            <Feather name="user" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
