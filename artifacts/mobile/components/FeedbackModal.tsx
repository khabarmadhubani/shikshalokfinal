import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { apiPost, apiFetch } from "@/lib/api";

interface FeedbackRow {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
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

const LABELS = ["", "Poor", "Fair", "Good", "Great", "Excellent!"];

export function FeedbackModal({ visible, onClose, userId, userName, courseId, courseTitle }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [existing, setExisting] = useState<FeedbackRow | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!visible || !courseId || !userId) return;
    setChecking(true);
    apiFetch<FeedbackRow[]>(`/api/feedback/course/${courseId}`)
      .then((rows) => {
        setExisting(rows.find((r) => r.userId === userId) ?? null);
      })
      .catch(() => setExisting(null))
      .finally(() => setChecking(false));
  }, [visible, courseId, userId]);

  const reset = () => { setRating(0); setComment(""); setDone(false); setExisting(null); };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async () => {
    if (rating === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL ?? ""}/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, userName, courseId, courseTitle, rating, comment }),
      });
      if (res.status === 409) {
        const data = await res.json();
        setExisting(data.existing);
        return;
      }
      setDone(true);
      setTimeout(() => { handleClose(); }, 1800);
    } catch {
      // silent fail
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}
        onPress={handleClose}
      >
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.background,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 24,
              paddingBottom: insets.bottom + 24,
            }}
          >
            {/* Handle */}
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: "center", marginBottom: 20 }} />

            {checking ? (
              <View style={{ alignItems: "center", paddingVertical: 32 }}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : existing ? (
              /* Already reviewed — show read-only */
              <View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.warning + "20", borderRadius: 10, padding: 12, marginBottom: 16 }}>
                  <Text style={{ fontSize: 15 }}>✅</Text>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.warning }}>You've already rated this course</Text>
                </View>
                <Text style={{ fontSize: 16, fontWeight: "800", color: colors.foreground, marginBottom: 4 }}>Your Review</Text>
                <Text style={{ fontSize: 12, color: colors.mutedForeground, marginBottom: 14 }}>{courseTitle}</Text>
                <View style={{ flexDirection: "row", gap: 6, justifyContent: "center", marginBottom: 10 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Text key={s} style={{ fontSize: 34, opacity: s <= existing.rating ? 1 : 0.2 }}>★</Text>
                  ))}
                </View>
                <Text style={{ textAlign: "center", fontSize: 13, color: colors.primary, fontWeight: "700", marginBottom: 14 }}>
                  {LABELS[existing.rating]}
                </Text>
                {existing.comment ? (
                  <View style={{ backgroundColor: colors.muted, borderRadius: 10, padding: 12, marginBottom: 14 }}>
                    <Text style={{ fontSize: 13, color: colors.mutedForeground, lineHeight: 20 }}>{existing.comment}</Text>
                  </View>
                ) : (
                  <Text style={{ fontSize: 12, color: colors.mutedForeground, fontStyle: "italic", marginBottom: 14 }}>No comment added.</Text>
                )}
                <Text style={{ fontSize: 11, color: colors.mutedForeground, marginBottom: 20, textAlign: "center" }}>
                  Submitted on {new Date(existing.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                </Text>
                <Pressable
                  onPress={handleClose}
                  style={({ pressed }) => ({
                    backgroundColor: colors.muted,
                    borderRadius: 14,
                    height: 50,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <Text style={{ color: colors.foreground, fontSize: 15, fontWeight: "700" }}>Close</Text>
                </Pressable>
              </View>
            ) : done ? (
              <View style={{ alignItems: "center", paddingVertical: 20 }}>
                <Text style={{ fontSize: 40, marginBottom: 12 }}>🎉</Text>
                <Text style={{ fontSize: 18, fontWeight: "800", color: colors.foreground }}>Thank you!</Text>
                <Text style={{ fontSize: 13, color: colors.mutedForeground, marginTop: 6 }}>Your feedback has been submitted.</Text>
              </View>
            ) : (
              <>
                <Text style={{ fontSize: 18, fontWeight: "800", color: colors.foreground, marginBottom: 4 }}>Rate this Course</Text>
                <Text style={{ fontSize: 13, color: colors.mutedForeground, marginBottom: 20 }}>{courseTitle}</Text>

                {/* Star Rating */}
                <View style={{ flexDirection: "row", gap: 10, justifyContent: "center", marginBottom: 20 }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable key={star} onPress={() => setRating(star)} hitSlop={8}>
                      <Text style={{ fontSize: 38, opacity: star <= rating ? 1 : 0.25 }}>★</Text>
                    </Pressable>
                  ))}
                </View>
                {rating > 0 && (
                  <Text style={{ textAlign: "center", fontSize: 12, color: colors.primary, fontWeight: "700", marginBottom: 16 }}>
                    {LABELS[rating]}
                  </Text>
                )}

                {/* Comment Input */}
                <TextInput
                  value={comment}
                  onChangeText={setComment}
                  placeholder="Share your thoughts (optional)..."
                  placeholderTextColor={colors.mutedForeground}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  style={{
                    backgroundColor: colors.muted,
                    borderRadius: 12,
                    padding: 14,
                    color: colors.foreground,
                    fontSize: 14,
                    minHeight: 100,
                    marginBottom: 20,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                />

                {/* Submit */}
                <Pressable
                  onPress={handleSubmit}
                  disabled={rating === 0 || submitting}
                  style={({ pressed }) => ({
                    backgroundColor: rating === 0 ? colors.muted : colors.primary,
                    borderRadius: 14,
                    height: 50,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={{ color: rating === 0 ? colors.mutedForeground : "#fff", fontSize: 15, fontWeight: "800" }}>
                      Submit Feedback
                    </Text>
                  )}
                </Pressable>
              </>
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}
