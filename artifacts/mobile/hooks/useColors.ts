import { useApp } from "@/context/AppContext";
import colors from "@/constants/colors";

export function useColors() {
  const { darkMode } = useApp();
  const theme = darkMode ? colors.dark : colors.light;
  return { ...theme, radius: colors.radius };
}
