import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function CategoryPill({ label, selected, onPress }: Props) {
  const colors = useColors();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animStyle, { marginRight: 8 }]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => { scale.value = withSpring(0.93, { damping: 15 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 15 }); }}
      >
        {selected ? (
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              paddingHorizontal: 18,
              paddingVertical: 9,
              borderRadius: 50,
              shadowColor: colors.gradientStart,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.4,
              shadowRadius: 8,
              elevation: 6,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#fff" }}>{label}</Text>
          </LinearGradient>
        ) : (
          <View
            style={{
              paddingHorizontal: 18,
              paddingVertical: 9,
              borderRadius: 50,
              backgroundColor: colors.card,
              borderWidth: 1.5,
              borderColor: colors.border,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: colors.mutedForeground }}>{label}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}
