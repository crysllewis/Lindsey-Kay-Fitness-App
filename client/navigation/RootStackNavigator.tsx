import React from "react";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { HeaderButton } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import TrainerTabNavigator from "@/navigation/TrainerTabNavigator";
import ClientTabNavigator from "@/navigation/ClientTabNavigator";
import LoginScreen from "@/screens/LoginScreen";
import AddAvailabilityScreen from "@/screens/AddAvailabilityScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";

export type RootStackParamList = {
  Login: undefined;
  TrainerMain: undefined;
  ClientMain: undefined;
  AddAvailability: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { user, isLoading } = useAuth();
  const { theme } = useTheme();

  if (isLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {user ? (
        <>
          {user.role === "trainer" ? (
            <Stack.Screen
              name="TrainerMain"
              component={TrainerTabNavigator}
              options={{ headerShown: false }}
            />
          ) : (
            <Stack.Screen
              name="ClientMain"
              component={ClientTabNavigator}
              options={{ headerShown: false }}
            />
          )}
          <Stack.Screen
            name="AddAvailability"
            component={AddAvailabilityScreen}
            options={({ navigation }) => ({
              presentation: "modal",
              headerTitle: "Set Availability",
              headerLeft: () => (
                <HeaderButton
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    navigation.goBack();
                  }}
                >
                  <Feather name="x" size={24} color={theme.text} />
                </HeaderButton>
              ),
            })}
          />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
