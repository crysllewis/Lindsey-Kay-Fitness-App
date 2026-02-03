import { Colors } from "@/constants/theme";

export function useTheme() {
  // Lindsey Kay Fitness brand uses dark mode exclusively
  const isDark = true;
  const theme = Colors.dark;

  return {
    theme,
    isDark,
  };
}
