import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Image,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, BrandColors } from "@/constants/theme";
import { getApiUrl } from "@/lib/query-client";

interface Trainer {
  id: string;
  name: string;
  email: string;
}

type Mode = "login" | "register";
type UserRole = "trainer" | "client";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { login, register, demoLogin } = useAuth();
  const [showDemoOptions, setShowDemoOptions] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("client");
  const [selectedTrainerId, setSelectedTrainerId] = useState<string | null>(null);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingTrainers, setLoadingTrainers] = useState(false);

  useEffect(() => {
    if (mode === "register" && role === "client") {
      fetchTrainers();
    }
  }, [mode, role]);

  const fetchTrainers = async () => {
    setLoadingTrainers(true);
    try {
      const response = await fetch(new URL("/api/trainers", getApiUrl()).toString());
      const data = await response.json();
      setTrainers(data);
    } catch (error) {
      console.error("Failed to fetch trainers:", error);
    } finally {
      setLoadingTrainers(false);
    }
  };

  const handleSubmit = async () => {
    if (!email || !password || (mode === "register" && !name)) {
      Alert.alert("Missing Fields", "Please fill in all fields");
      return;
    }

    if (mode === "register" && role === "client" && !selectedTrainerId) {
      Alert.alert("Select Trainer", "Please select your trainer to continue");
      return;
    }

    setIsLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password, role, role === "client" ? selectedTrainerId! : undefined);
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

  const handleDemoLogin = async (demoRole: UserRole) => {
    setDemoLoading(true);
    try {
      await demoLogin(demoRole);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", error.message || "Failed to start demo");
    } finally {
      setDemoLoading(false);
    }
  };

  const toggleDemoOptions = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowDemoOptions(!showDemoOptions);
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
                  setSelectedTrainerId(null);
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
                  setSelectedTrainerId(null);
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

        {mode === "register" && role === "client" ? (
          <View style={styles.trainerPickerContainer}>
            <ThemedText type="small" style={styles.roleLabel}>
              Select your trainer:
            </ThemedText>
            {loadingTrainers ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color={theme.primary} size="small" />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  Loading trainers...
                </ThemedText>
              </View>
            ) : trainers.length === 0 ? (
              <View style={[styles.noTrainersBox, { backgroundColor: theme.backgroundDefault, borderColor: BrandColors.pink30 }]}>
                <Feather name="alert-circle" size={20} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  No trainers available yet. Please try again later.
                </ThemedText>
              </View>
            ) : (
              <View style={styles.trainerList}>
                {trainers.map((trainer) => (
                  <Pressable
                    key={trainer.id}
                    style={[
                      styles.trainerOption,
                      {
                        backgroundColor:
                          selectedTrainerId === trainer.id
                            ? BrandColors.pink20
                            : theme.backgroundDefault,
                        borderColor:
                          selectedTrainerId === trainer.id
                            ? theme.primary
                            : BrandColors.pink30,
                      },
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedTrainerId(trainer.id);
                    }}
                    testID={`button-trainer-${trainer.id}`}
                  >
                    <View style={styles.trainerInfo}>
                      <View style={[styles.trainerAvatar, { backgroundColor: BrandColors.pink30 }]}>
                        <Feather name="user" size={16} color={theme.primary} />
                      </View>
                      <View>
                        <ThemedText type="body" style={{ fontWeight: "600" }}>
                          {trainer.name}
                        </ThemedText>
                      </View>
                    </View>
                    {selectedTrainerId === trainer.id ? (
                      <Feather name="check-circle" size={20} color={theme.primary} />
                    ) : null}
                  </Pressable>
                ))}
              </View>
            )}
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

        <View style={styles.dividerContainer}>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <ThemedText type="small" style={{ color: theme.textSecondary, paddingHorizontal: Spacing.md }}>
            or
          </ThemedText>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
        </View>

        <Pressable onPress={toggleDemoOptions} style={styles.demoButton} testID="button-try-demo">
          <Feather name="play-circle" size={18} color={theme.primary} />
          <ThemedText type="body" style={{ color: theme.primary, fontWeight: "600" }}>
            Try Demo
          </ThemedText>
          <Feather 
            name={showDemoOptions ? "chevron-up" : "chevron-down"} 
            size={18} 
            color={theme.primary} 
          />
        </Pressable>

        {showDemoOptions ? (
          <View style={styles.demoOptions}>
            <Pressable
              onPress={() => handleDemoLogin("trainer")}
              style={[
                styles.demoOption,
                { 
                  backgroundColor: theme.backgroundDefault,
                  borderColor: BrandColors.pink30,
                }
              ]}
              disabled={demoLoading}
              testID="button-demo-trainer"
            >
              {demoLoading ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <>
                  <Feather name="award" size={20} color={theme.primary} />
                  <View style={styles.demoOptionText}>
                    <ThemedText type="body" style={{ fontWeight: "600" }}>
                      Demo as Trainer
                    </ThemedText>
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>
                      Manage schedule & clients
                    </ThemedText>
                  </View>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={() => handleDemoLogin("client")}
              style={[
                styles.demoOption,
                { 
                  backgroundColor: theme.backgroundDefault,
                  borderColor: BrandColors.pink30,
                }
              ]}
              disabled={demoLoading}
              testID="button-demo-client"
            >
              {demoLoading ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <>
                  <Feather name="user" size={20} color={theme.primary} />
                  <View style={styles.demoOptionText}>
                    <ThemedText type="body" style={{ fontWeight: "600" }}>
                      Demo as Client
                    </ThemedText>
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>
                      Browse & book sessions
                    </ThemedText>
                  </View>
                </>
              )}
            </Pressable>
          </View>
        ) : null}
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
  trainerPickerContainer: {
    gap: Spacing.sm,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
  noTrainersBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  trainerList: {
    gap: Spacing.sm,
  },
  trainerOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  trainerInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  trainerAvatar: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButton: {
    marginTop: Spacing.md,
  },
  toggleButton: {
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: Spacing.md,
  },
  divider: {
    flex: 1,
    height: 1,
  },
  demoButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  demoOptions: {
    gap: Spacing.md,
  },
  demoOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  demoOptionText: {
    flex: 1,
    gap: 2,
  },
});
