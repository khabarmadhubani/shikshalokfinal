import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: Date;
}

const SUGGESTED = [
  "Explain Newton's Laws of Motion",
  "How to solve quadratic equations?",
  "What is photosynthesis?",
  "Difference between mitosis and meiosis",
];

const AI_RESPONSES: Record<string, string> = {
  default: "That is a great question! Let me help you understand this concept.\n\nThis topic is fundamental to your studies. The key idea is to break it down into smaller parts and understand each one systematically.\n\nWould you like me to explain with a specific example or practice problem?",
  newton: "Newton's Laws of Motion are three fundamental laws:\n\n1. **First Law (Inertia)**: An object at rest stays at rest, and an object in motion stays in motion unless acted upon by an external force.\n\n2. **Second Law (F=ma)**: Force equals mass times acceleration. This explains how the velocity of an object changes when subjected to an external force.\n\n3. **Third Law (Action-Reaction)**: For every action, there is an equal and opposite reaction.\n\nThese laws form the foundation of classical mechanics!",
  quadratic: "To solve a quadratic equation ax² + bx + c = 0:\n\n**Method 1: Factoring**\nFind two numbers that multiply to ac and add to b.\n\n**Method 2: Quadratic Formula**\nx = (-b ± √(b²-4ac)) / 2a\n\n**Steps:**\n1. Identify a, b, and c\n2. Calculate the discriminant: D = b² - 4ac\n3. If D > 0: two real solutions\n4. If D = 0: one repeated solution\n5. If D < 0: no real solutions\n\nPractice tip: Always verify your answer by substituting back!",
};

function getAIResponse(question: string): string {
  const lower = question.toLowerCase();
  if (lower.includes("newton")) return AI_RESPONSES.newton;
  if (lower.includes("quadratic")) return AI_RESPONSES.quadratic;
  return AI_RESPONSES.default;
}

export default function AIDoubtScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hello! I am your AI doubt solver. Ask me any question about your studies and I will help you understand it clearly.\n\nYou can ask about Mathematics, Physics, Chemistry, Biology, or any other subject!",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      text: text.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    await new Promise((r) => setTimeout(r, 1500));

    const aiMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      text: getAIResponse(text),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, aiMsg]);
    setIsLoading(false);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad,
      paddingHorizontal: 20,
      paddingBottom: 14,
      backgroundColor: colors.background,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    headerInfo: {
      flex: 1,
    },
    headerTitle: {
      fontSize: 17,
      fontWeight: "800",
      color: colors.foreground,
    },
    headerSub: {
      fontSize: 12,
      color: colors.success,
      fontWeight: "600",
    },
    aiAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    messagesList: {
      padding: 16,
    },
    messageBubble: {
      maxWidth: "85%",
      borderRadius: 16,
      padding: 12,
      marginBottom: 12,
    },
    userBubble: {
      alignSelf: "flex-end",
      backgroundColor: colors.primary,
      borderBottomRightRadius: 4,
    },
    aiBubble: {
      alignSelf: "flex-start",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderBottomLeftRadius: 4,
    },
    messageText: {
      fontSize: 14,
      lineHeight: 20,
    },
    timeText: {
      fontSize: 10,
      marginTop: 4,
    },
    loadingBubble: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      alignSelf: "flex-start",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      borderBottomLeftRadius: 4,
      padding: 14,
      marginBottom: 12,
    },
    loadingText: {
      fontSize: 13,
      color: colors.mutedForeground,
    },
    suggestionsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      paddingHorizontal: 16,
      paddingBottom: 12,
    },
    suggestion: {
      backgroundColor: colors.secondary,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 50,
      borderWidth: 1,
      borderColor: colors.border,
    },
    suggestionText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.primary,
    },
    inputRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 10,
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 10),
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    inputBox: {
      flex: 1,
      borderRadius: colors.radius,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.foreground,
      maxHeight: 100,
    },
    sendBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
  });

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === "user";
    return (
      <View style={[s.messageBubble, isUser ? s.userBubble : s.aiBubble]}>
        <Text style={[s.messageText, { color: isUser ? "white" : colors.foreground }]}>
          {item.text}
        </Text>
        <Text style={[s.timeText, { color: isUser ? "rgba(255,255,255,0.6)" : colors.mutedForeground }]}>
          {item.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={s.header}>
        <View style={s.headerRow}>
          <Pressable onPress={() => router.back()} style={{ paddingRight: 4 }}>
            <Text style={{ fontSize: 18, fontWeight: "700", color: colors.foreground }}>←</Text>
          </Pressable>
          <View style={s.aiAvatar}>
            <Text style={{ fontSize: 14, fontWeight: "900", color: "white" }}>AI</Text>
          </View>
          <View style={s.headerInfo}>
            <Text style={s.headerTitle}>AI Doubt Solver</Text>
            <Text style={s.headerSub}>Online - Ready to help</Text>
          </View>
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.messagesList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        ListFooterComponent={
          isLoading ? (
            <View style={s.loadingBubble}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={s.loadingText}>Thinking...</Text>
            </View>
          ) : null
        }
      />

      {messages.length <= 1 && (
        <View style={s.suggestionsRow}>
          {SUGGESTED.map((s) => (
            <Pressable key={s} style={{ backgroundColor: colors.secondary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 50, borderWidth: 1, borderColor: colors.border }} onPress={() => sendMessage(s)}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: colors.primary }}>{s}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={s.inputRow}>
        <TextInput
          style={s.inputBox}
          placeholder="Ask your doubt..."
          placeholderTextColor={colors.mutedForeground}
          value={input}
          onChangeText={setInput}
          multiline
          returnKeyType="send"
          onSubmitEditing={() => sendMessage(input)}
        />
        <Pressable style={s.sendBtn} onPress={() => sendMessage(input)} disabled={!input.trim() || isLoading}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: "white" }}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
