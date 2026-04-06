import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  text: string;
  index: number;
  selected: boolean;
  correct?: boolean;
  wrong?: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

const OPTION_LABELS = ["A", "B", "C", "D"];

export function QuizOption({ text, index, selected, correct, wrong, onSelect, disabled }: Props) {
  const colors = useColors();

  let bg = colors.card;
  let border = colors.border;
  let textColor = colors.foreground;
  let badge: React.ReactNode = null;

  if (correct) {
    bg = colors.success + "18";
    border = colors.success;
    textColor = colors.success;
    badge = (
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.success, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 12, fontWeight: "900", color: "#fff" }}>✓</Text>
      </View>
    );
  } else if (wrong) {
    bg = colors.destructive + "18";
    border = colors.destructive;
    textColor = colors.destructive;
    badge = (
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.destructive, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 12, fontWeight: "900", color: "#fff" }}>✗</Text>
      </View>
    );
  } else if (selected) {
    bg = colors.primary + "18";
    border = colors.primary;
    textColor = colors.primary;
  }

  const styles = StyleSheet.create({
    option: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      borderRadius: colors.radius,
      borderWidth: 1.5,
      marginBottom: 10,
      backgroundColor: bg,
      borderColor: border,
    },
    label: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: border + "30",
      alignItems: "center",
      justifyContent: "center",
    },
    labelText: {
      fontSize: 13,
      fontWeight: "700",
      color: textColor,
    },
    text: {
      flex: 1,
      fontSize: 14,
      color: textColor,
      lineHeight: 20,
    },
  });

  return (
    <Pressable style={styles.option} onPress={onSelect} disabled={disabled}>
      <View style={styles.label}>
        <Text style={styles.labelText}>{OPTION_LABELS[index]}</Text>
      </View>
      <Text style={styles.text}>{text}</Text>
      {badge}
    </Pressable>
  );
}
