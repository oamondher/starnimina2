import React, { createContext, useContext, useState, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type ThemeMode = "light" | "dark";

export interface Theme {
  mode: ThemeMode;
  bg: string;
  bgSecondary: string;
  surface: string;
  surfaceAlt: string;
  card: string;
  cardBorder: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  headerBg: string;
  headerText: string;
  tabBg: string;
  tabActive: string;
  tabInactive: string;
  inputBg: string;
  inputBorder: string;
  inputText: string;
  gradient1: readonly [string, string];
  gradient2: readonly [string, string];
  gradient3: readonly [string, string];
  gradient4: readonly [string, string];
  gradientPrimary: readonly [string, string];
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  warning: string;
  shadow: string;
  divider: string;
}

export const lightTheme: Theme = {
  mode: "light",
  bg: "#F0F2F5",
  bgSecondary: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceAlt: "#F8FAFC",
  card: "#FFFFFF",
  cardBorder: "rgba(0,0,0,0.06)",
  text: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#94A3B8",
  accent: "#6366F1",
  accentSoft: "rgba(99,102,241,0.08)",
  headerBg: "#FFFFFF",
  headerText: "#0F172A",
  tabBg: "#FFFFFF",
  tabActive: "#6366F1",
  tabInactive: "#94A3B8",
  inputBg: "#F1F5F9",
  inputBorder: "#E2E8F0",
  inputText: "#0F172A",
  gradient1: ["#6366F1", "#A855F7"] as const,  // indigo → purple
  gradient2: ["#EC4899", "#F43F5E"] as const,  // pink → rose
  gradient3: ["#10B981", "#06B6D4"] as const,  // emerald → cyan
  gradient4: ["#F59E0B", "#EF4444"] as const,  // amber → red
  gradientPrimary: ["#6366F1", "#8B5CF6"] as const,
  success: "#10B981",
  successSoft: "rgba(16,185,129,0.08)",
  danger: "#EF4444",
  dangerSoft: "rgba(239,68,68,0.08)",
  info: "#3B82F6",
  infoSoft: "rgba(59,130,246,0.08)",
  warning: "#F59E0B",
  shadow: "rgba(0,0,0,0.08)",
  divider: "#E2E8F0",
};

export const darkTheme: Theme = {
  mode: "dark",
  bg: "#030714",
  bgSecondary: "#0C1221",
  surface: "#0C1221",
  surfaceAlt: "#141C2E",
  card: "#0C1221",
  cardBorder: "rgba(255,255,255,0.08)",
  text: "#F0F1F3",
  textSecondary: "#8B95A5",
  textMuted: "#4A5568",
  accent: "#8F9BFF",
  accentSoft: "rgba(143,155,255,0.10)",
  headerBg: "#0C1221",
  headerText: "#F0F1F3",
  tabBg: "rgba(3,7,20,0.92)",
  tabActive: "#8F9BFF",
  tabInactive: "#4A5568",
  inputBg: "#030714",
  inputBorder: "rgba(255,255,255,0.08)",
  inputText: "#F0F1F3",
  gradient1: ["#8F9BFF", "#6C7CFF"] as const,
  gradient2: ["#A78BFA", "#7C3AED"] as const,
  gradient3: ["#60A5FA", "#3B82F6"] as const,
  gradient4: ["#34D399", "#10B981"] as const,
  gradientPrimary: ["#8F9BFF", "#6C7CFF"] as const,
  success: "#34D399",
  successSoft: "rgba(52,211,153,0.10)",
  danger: "#FB7185",
  dangerSoft: "rgba(251,113,133,0.10)",
  info: "#60A5FA",
  infoSoft: "rgba(96,165,250,0.10)",
  warning: "#FBBF24",
  shadow: "rgba(0,0,0,0.4)",
  divider: "rgba(255,255,255,0.05)",
};

const THEME_KEY = "star4you_theme";

interface ThemeCtx {
  theme: Theme;
  toggleTheme: () => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeCtx>({
  theme: darkTheme,
  toggleTheme: () => {},
  isDark: true,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("dark");

  React.useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then((saved) => {
      if (saved === "dark" || saved === "light") setMode(saved);
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      const next = prev === "light" ? "dark" : "light";
      AsyncStorage.setItem(THEME_KEY, next);
      return next;
    });
  }, []);

  const theme = mode === "dark" ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDark: mode === "dark" }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

// Re-export legacy theme constants used by all screens
export { COLORS, GRADIENTS, FONTS, SPACE, SHADOWS, GLASS_CARD, GLASS_CARD_GOLD, NEO_GLASS, NEO_GLASS_GOLD, NEBULA_PATCHES } from "./themeOld";
