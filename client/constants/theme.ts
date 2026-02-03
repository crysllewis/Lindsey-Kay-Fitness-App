import { Platform } from "react-native";

export const BrandColors = {
  deepBlack: "#0d0207",
  hotPink: "#f300d5",
  creamWhite: "#e4d9d7",
  softPink: "#e4d7dd",
  darkBurgundy: "#1a0a12",
  darkBurgundyAlt: "#1a0a10",
  pink30: "rgba(243, 0, 213, 0.3)",
  pink20: "rgba(243, 0, 213, 0.2)",
  pink10: "rgba(243, 0, 213, 0.1)",
};

export const Colors = {
  light: {
    text: BrandColors.deepBlack,
    textSecondary: "#4a3842",
    buttonText: BrandColors.creamWhite,
    tabIconDefault: "#8a7a82",
    tabIconSelected: BrandColors.hotPink,
    link: BrandColors.hotPink,
    primary: BrandColors.hotPink,
    primaryVariant: "#d900be",
    success: "#06D6A0",
    error: "#EF476F",
    border: "rgba(13, 2, 7, 0.15)",
    backgroundRoot: BrandColors.creamWhite,
    backgroundDefault: "#ffffff",
    backgroundSecondary: BrandColors.softPink,
    backgroundTertiary: "#ddd0d4",
  },
  dark: {
    text: BrandColors.creamWhite,
    textSecondary: BrandColors.softPink,
    buttonText: BrandColors.creamWhite,
    tabIconDefault: "#8a7a82",
    tabIconSelected: BrandColors.hotPink,
    link: BrandColors.hotPink,
    primary: BrandColors.hotPink,
    primaryVariant: "#ff1ae8",
    success: "#06D6A0",
    error: "#EF476F",
    border: BrandColors.pink30,
    backgroundRoot: BrandColors.deepBlack,
    backgroundDefault: BrandColors.darkBurgundy,
    backgroundSecondary: BrandColors.darkBurgundyAlt,
    backgroundTertiary: "#2a1a22",
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
  "3xl": 36,
  "4xl": 48,
  "5xl": 64,
  inputHeight: 48,
  buttonHeight: 52,
};

export const BorderRadius = {
  none: 0,
  xs: 6,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 30,
  "2xl": 40,
  "3xl": 50,
  full: 9999,
};

export const Typography = {
  hero: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: "700" as const,
    fontFamily: "ZillaSlabHighlight_700Bold",
  },
  h1: {
    fontSize: 36,
    lineHeight: 44,
    fontWeight: "700" as const,
    fontFamily: "Outfit_700Bold",
  },
  h2: {
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "600" as const,
    fontFamily: "Outfit_600SemiBold",
  },
  h3: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "600" as const,
    fontFamily: "Outfit_600SemiBold",
  },
  h4: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: "600" as const,
    fontFamily: "Outfit_600SemiBold",
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "400" as const,
    fontFamily: "Outfit_400Regular",
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400" as const,
    fontFamily: "Outfit_400Regular",
  },
  link: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "500" as const,
    fontFamily: "Outfit_500Medium",
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "Outfit, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Zilla Slab Highlight, Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
