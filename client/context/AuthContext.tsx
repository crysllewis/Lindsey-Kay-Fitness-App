import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "@/lib/query-client";

type UserRole = "trainer" | "client";

interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  trainerId?: string | null;
  sessionType?: number | null;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: UserRole, trainerId?: string) => Promise<void>;
  demoLogin: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  updateTrainer: (trainerId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const stored = await AsyncStorage.getItem("user");
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await apiRequest("POST", "/api/auth/login", { email, password });
    const userData = await response.json();
    setUser(userData);
    await AsyncStorage.setItem("user", JSON.stringify(userData));
  };

  const register = async (name: string, email: string, password: string, role: UserRole, trainerId?: string) => {
    const response = await apiRequest("POST", "/api/auth/register", { name, email, password, role, trainerId });
    const userData = await response.json();
    setUser(userData);
    await AsyncStorage.setItem("user", JSON.stringify(userData));
  };

  const demoLogin = async (role: UserRole) => {
    const response = await apiRequest("POST", "/api/auth/demo", { role });
    const userData = await response.json();
    setUser(userData);
    await AsyncStorage.setItem("user", JSON.stringify(userData));
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem("user");
  };

  const updateTrainer = async (trainerId: string) => {
    if (!user) throw new Error("No user logged in");
    const response = await apiRequest("PUT", `/api/user/${user.id}/trainer`, { trainerId });
    const userData = await response.json();
    setUser(userData);
    await AsyncStorage.setItem("user", JSON.stringify(userData));
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, demoLogin, logout, updateTrainer }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
