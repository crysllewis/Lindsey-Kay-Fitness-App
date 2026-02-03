import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";

type Mode = "login" | "register";
type UserRole = "trainer" | "client";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { login, register } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("client");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password || (mode === "register" && !name)) {
      Alert.alert("Missing Fields", "Please fill in all fields");
      return;
    }

    setIsLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password, role);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", error.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMode(mode === "login" ? "register" : "login");
  };

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing["3xl"] }]}>
      <View style={[styles.glowBackground, { backgroundColor: BrandColors.pink10 }]} />
      
      <Animated.View entering={FadeInUp.duration(600)} style={styles.logoContainer}>
        <View style={styles.logoGlow}>
          <Image
            source={require("../../assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <ThemedText type="body" style={[styles.subtitle, { color: theme.textSecondary }]}>
          {mode === "login" ? "Welcome back!" : "Create your account"}
        </ThemedText>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(600)} style={styles.formContainer}>
        {mode === "register" ? (
          <View style={[styles.inputWrapper, { borderColor: BrandColors.pink30 }]}>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundDefault,
                  color: theme.text,
                },
              ]}
              placeholder="Full Name"
              placeholderTextColor={theme.textSecondary}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              testID="input-name"
            />
          </View>
        ) : null}

        <View style={[styles.inputWrapper, { borderColor: BrandColors.pink30 }]}>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.backgroundDefault,
                color: theme.text,
              },
            ]}
            placeholder="Email"
            placeholderTextColor={theme.textSecondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            testID="input-email"
          />
        </View>

        <View style={[styles.inputWrapper, { borderColor: BrandColors.pink30 }]}>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.backgroundDefault,
                color: theme.text,
              },
            ]}
            placeholder="Password"
            placeholderTextColor={theme.textSecondary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            testID="input-password"
          />
        </View>

        {mode === "register" ? (
          <View style={styles.roleContainer}>
            <ThemedText type="small" style={styles.roleLabel}>
              I am a:
            </ThemedText>
            <View style={styles.roleButtons}>
              <Pressable
                style={[
                  styles.roleButton,
                  {
                    backgroundColor:
                      role === "client" ? theme.primary : theme.backgroundDefault,
                    borderColor: role === "client" ? theme.primary : BrandColors.pink30,
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setRole("client");
                }}
                testID="button-role-client"
              >
                <ThemedText
                  type="small"
                  style={{ 
                    color: role === "client" ? BrandColors.creamWhite : theme.text,
                    fontWeight: "600",
                  }}
                >
                  Client
                </ThemedText>
              </Pressable>
              <Pressable
                style={[
                  styles.roleButton,
                  {
                    backgroundColor:
                      role === "trainer" ? theme.primary : theme.backgroundDefault,
                    borderColor: role === "trainer" ? theme.primary : BrandColors.pink30,
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setRole("trainer");
                }}
                testID="button-role-trainer"
              >
                <ThemedText
                  type="small"
                  style={{ 
                    color: role === "trainer" ? BrandColors.creamWhite : theme.text,
                    fontWeight: "600",
                  }}
                >
                  Trainer
                </ThemedText>
              </Pressable>
            </View>
          </View>
        ) : null}

        <Button onPress={handleSubmit} disabled={isLoading} style={styles.submitButton}>
          {isLoading ? (
            <ActivityIndicator color={BrandColors.creamWhite} size="small" />
          ) : mode === "login" ? (
            "Sign In"
          ) : (
            "Create Account"
          )}
        </Button>

        <Pressable onPress={toggleMode} style={styles.toggleButton}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <ThemedText type="link">{mode === "login" ? "Sign Up" : "Sign In"}</ThemedText>
          </ThemedText>
        </Pressable>
      </Animated.View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
  },
  glowBackground: {
    position: "absolute",
    top: -100,
    left: -100,
    right: -100,
    height: 400,
    borderRadius: 200,
    opacity: 0.5,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: Spacing["4xl"],
  },
  logoGlow: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: Spacing.lg,
    borderRadius: BorderRadius.md,
    shadowColor: BrandColors.hotPink,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
  },
  logo: {
    width: 180,
    height: 90,
    marginBottom: Spacing.lg,
    alignSelf: "center",
  },
  title: {
    textAlign: "center",
  },
  subtitle: {
    marginTop: Spacing["2xl"],
    textAlign: "center",
  },
  formContainer: {
    gap: Spacing.lg,
  },
  inputWrapper: {
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    overflow: "hidden",
  },
  input: {
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
  },
  roleContainer: {
    gap: Spacing.sm,
  },
  roleLabel: {
    marginLeft: Spacing.xs,
  },
  roleButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  roleButton: {
    flex: 1,
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
  toggleButton: {
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
});
