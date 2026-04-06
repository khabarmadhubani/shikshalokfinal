import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { apiFetch, apiPost } from "@/lib/api";

interface Doubt {
  id: string;
  title: string;
  status: string;
  createdAt: string;
}

interface Message {
  id: string;
  senderName: string;
  senderType: string;
  message: string;
  createdAt: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
}

export function ChatModal({ visible, onClose, userId, userName, courseId, courseTitle }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const flatRef = useRef<FlatList>(null);

  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [activeDoubt, setActiveDoubt] = useState<Doubt | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [view, setView] = useState<"list" | "new" | "chat">("list");
  const [newTitle, setNewTitle] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadDoubts = useCallback(async () => {
    try {
      const all = await apiFetch<Doubt[]>(`/api/doubts/course/${courseId}`);
      setDoubts(all.filter((d) => d.userId === userId));
    } catch {}
  }, [courseId, userId]);

  const loadMessages = useCallback(async (doubtId: string) => {
    try {
      const msgs = await apiFetch<Message[]>(`/api/doubts/${doubtId}/messages`);
      setMessages(msgs);
      setTimeout(() => flatRef.current?.scrollToEnd({ animated: false }), 100);
    } catch {}
  }, []);

  useEffect(() => {
    if (!visible) return;
    setView("list");
    setActiveDoubt(null);
    setMessages([]);
    setInput("");
    setNewTitle("");
    loadDoubts();
  }, [visible, loadDoubts]);

  useEffect(() => {
    if (view === "chat" && activeDoubt) {
      loadMessages(activeDoubt.id);
      pollRef.current = setInterval(() => loadMessages(activeDoubt.id), 5000);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [view, activeDoubt, loadMessages]);

  const openDoubt = (doubt: Doubt) => {
    setActiveDoubt(doubt);
    setView("chat");
  };

  const createDoubt = async () => {
    if (!newTitle.trim()) return;
    setSending(true);
    try {
      const doubt = await apiPost<Doubt>("/api/doubts", {
        userId,
        userName,
        courseId,
        courseTitle,
        title: newTitle.trim(),
        initialMessage: newTitle.trim(),
      });
      await loadDoubts();
      setNewTitle("");
      setActiveDoubt(doubt);
      setView("chat");
    } catch {}
    finally { setSending(false); }
  };

  const sendMessage = async () => {
    if (!input.trim() || !activeDoubt) return;
    const text = input.trim();
    setInput("");
    setSending(true);
    try {
      await apiPost(`/api/doubts/${activeDoubt.id}/messages`, {
        senderName: userName,
        senderType: "student",
        message: text,
      });
      await loadMessages(activeDoubt.id);
    } catch {}
    finally { setSending(false); }
  };

  const statusColor = (s: string) =>
    s === "answered" ? "#22c55e" : s === "closed" ? colors.mutedForeground : "#f59e0b";

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.background }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        {/* Header */}
        <View style={{
          flexDirection: "row", alignItems: "center", justifyContent: "space-between",
          padding: 16, paddingTop: insets.top + 16,
          borderBottomWidth: 1, borderBottomColor: colors.border,
          backgroundColor: colors.background,
        }}>
          {view !== "list" ? (
            <Pressable onPress={() => setView("list")} hitSlop={10}>
              <Text style={{ fontSize: 16, color: colors.primary, fontWeight: "700" }}>← Back</Text>
            </Pressable>
          ) : (
            <View style={{ width: 60 }} />
          )}
          <Text style={{ fontSize: 16, fontWeight: "800", color: colors.foreground }}>
            {view === "list" ? "My Doubts" : view === "new" ? "New Doubt" : (activeDoubt?.title ?? "Chat")}
          </Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Text style={{ fontSize: 16, color: colors.mutedForeground, fontWeight: "700" }}>✕</Text>
          </Pressable>
        </View>

        {/* List View */}
        {view === "list" && (
          <View style={{ flex: 1 }}>
            <FlatList
              data={doubts}
              keyExtractor={(d) => d.id}
              contentContainerStyle={{ padding: 16, gap: 10 }}
              ListEmptyComponent={
                <View style={{ alignItems: "center", paddingTop: 60 }}>
                  <Text style={{ fontSize: 36, marginBottom: 12 }}>💬</Text>
                  <Text style={{ fontSize: 15, fontWeight: "700", color: colors.foreground }}>No doubts yet</Text>
                  <Text style={{ fontSize: 13, color: colors.mutedForeground, marginTop: 6 }}>Ask your first question below</Text>
                </View>
              }
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => openDoubt(item)}
                  style={({ pressed }) => ({
                    backgroundColor: colors.card,
                    borderRadius: 12,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: colors.foreground, marginBottom: 4 }} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={{ backgroundColor: statusColor(item.status) + "20", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
                    <Text style={{ fontSize: 10, fontWeight: "700", color: statusColor(item.status), textTransform: "capitalize" }}>
                      {item.status}
                    </Text>
                  </View>
                  <Text style={{ color: colors.mutedForeground, fontSize: 16 }}>›</Text>
                </Pressable>
              )}
            />
            <View style={{ padding: 16, paddingBottom: insets.bottom + 16, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Pressable
                onPress={() => setView("new")}
                style={({ pressed }) => ({
                  backgroundColor: colors.primary,
                  borderRadius: 14,
                  height: 50,
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "row",
                  gap: 8,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Text style={{ fontSize: 18, color: "#fff" }}>+</Text>
                <Text style={{ fontSize: 15, fontWeight: "800", color: "#fff" }}>Ask a New Doubt</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* New Doubt View */}
        {view === "new" && (
          <View style={{ flex: 1, padding: 20, gap: 16 }}>
            <Text style={{ fontSize: 13, color: colors.mutedForeground }}>
              Describe your doubt clearly so the educator can help you better.
            </Text>
            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="What's your question? (e.g. 'How does recursion work?')"
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              autoFocus
              style={{
                backgroundColor: colors.muted,
                borderRadius: 12,
                padding: 14,
                color: colors.foreground,
                fontSize: 14,
                minHeight: 120,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
            <Pressable
              onPress={createDoubt}
              disabled={!newTitle.trim() || sending}
              style={({ pressed }) => ({
                backgroundColor: !newTitle.trim() ? colors.muted : colors.primary,
                borderRadius: 14,
                height: 50,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.85 : 1,
              })}
            >
              {sending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: !newTitle.trim() ? colors.mutedForeground : "#fff", fontSize: 15, fontWeight: "800" }}>
                  Submit Doubt
                </Text>
              )}
            </Pressable>
          </View>
        )}

        {/* Chat View */}
        {view === "chat" && (
          <View style={{ flex: 1 }}>
            <FlatList
              ref={flatRef}
              data={messages}
              keyExtractor={(m) => m.id}
              contentContainerStyle={{ padding: 16, gap: 12 }}
              ListEmptyComponent={
                <View style={{ alignItems: "center", paddingTop: 40 }}>
                  <Text style={{ fontSize: 13, color: colors.mutedForeground }}>No messages yet. Start the conversation!</Text>
                </View>
              }
              renderItem={({ item }) => {
                const isStudent = item.senderType === "student";
                return (
                  <View style={{ alignItems: isStudent ? "flex-end" : "flex-start" }}>
                    <Text style={{ fontSize: 10, color: colors.mutedForeground, marginBottom: 3, marginHorizontal: 4 }}>
                      {item.senderName} · {item.senderType !== "student" ? "Educator" : "You"}
                    </Text>
                    <View style={{
                      maxWidth: "80%",
                      backgroundColor: isStudent ? colors.primary : colors.card,
                      borderRadius: 16,
                      borderBottomRightRadius: isStudent ? 4 : 16,
                      borderBottomLeftRadius: isStudent ? 16 : 4,
                      padding: 12,
                      borderWidth: isStudent ? 0 : 1,
                      borderColor: colors.border,
                    }}>
                      <Text style={{ fontSize: 14, color: isStudent ? "#fff" : colors.foreground, lineHeight: 20 }}>
                        {item.message}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 9, color: colors.mutedForeground, marginTop: 3, marginHorizontal: 4 }}>
                      {new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </Text>
                  </View>
                );
              }}
            />
            {/* Input bar */}
            <View style={{
              flexDirection: "row", alignItems: "flex-end", gap: 10,
              padding: 12, paddingBottom: insets.bottom + 12,
              borderTopWidth: 1, borderTopColor: colors.border,
              backgroundColor: colors.background,
            }}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Type a message..."
                placeholderTextColor={colors.mutedForeground}
                multiline
                style={{
                  flex: 1,
                  backgroundColor: colors.muted,
                  borderRadius: 20,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  color: colors.foreground,
                  fontSize: 14,
                  maxHeight: 100,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              />
              <Pressable
                onPress={sendMessage}
                disabled={!input.trim() || sending}
                style={{
                  width: 42, height: 42, borderRadius: 21,
                  backgroundColor: input.trim() ? colors.primary : colors.muted,
                  alignItems: "center", justifyContent: "center",
                }}
              >
                {sending ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={{ fontSize: 18, color: "#fff" }}>↑</Text>
                )}
              </Pressable>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
