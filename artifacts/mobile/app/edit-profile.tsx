import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { API_BASE } from "@/lib/api";

export default function EditProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useApp();

  const [form, setForm] = useState({
    name: user?.name ?? "",
    lastName: user?.lastName ?? "",
    email: user?.email ?? "",
    mobile: user?.mobile ?? "",
    address: user?.address ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email";
    if (form.mobile && !/^[0-9+\-\s]{7,15}$/.test(form.mobile.trim())) e.mobile = "Enter a valid phone number";
    return e;
  }

  async function handleSave() {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    if (!user?.id) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim().toLowerCase(),
          mobile: form.mobile.trim(),
          address: form.address.trim(),
        }),
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? "Update failed");
      }
      await updateUser({
        name: form.name.trim(),
        lastName: form.lastName.trim() || undefined,
        email: form.email.trim().toLowerCase(),
        mobile: form.mobile.trim() || undefined,
        address: form.address.trim() || undefined,
      });
      Alert.alert("Profile Updated", "Your profile has been saved successfully.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert("Error", String(err instanceof Error ? err.message : err));
    } finally {
      setSaving(false);
    }
  }

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: topPad,
      paddingHorizontal: 20,
      paddingBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.background,
    },
    backBtn: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
      borderRadius: 10,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerTitle: { fontSize: 20, fontWeight: "800", color: colors.foreground, flex: 1 },
    saveBtn: {
      paddingHorizontal: 18,
      paddingVertical: 8,
      backgroundColor: colors.primary,
      borderRadius: colors.radius,
      alignItems: "center",
      justifyContent: "center",
      minWidth: 72,
    },
    saveBtnText: { fontSize: 14, fontWeight: "700", color: colors.primaryForeground },
    scroll: { flex: 1 },
    content: { padding: 20, paddingBottom: 60 },
    sectionLabel: {
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 0.8,
      color: colors.mutedForeground,
      textTransform: "uppercase",
      marginBottom: 12,
      marginTop: 24,
    },
    fieldGroup: {
      backgroundColor: colors.card,
      borderRadius: colors.radius * 1.2,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    field: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    fieldLast: { borderBottomWidth: 0 },
    fieldIcon: { fontSize: 18, marginRight: 12, width: 24, textAlign: "center" },
    fieldInner: { flex: 1 },
    fieldLabel: { fontSize: 11, fontWeight: "600", color: colors.mutedForeground, marginBottom: 2 },
    fieldInput: {
      fontSize: 15,
      fontWeight: "500",
      color: colors.foreground,
      padding: 0,
      margin: 0,
    },
    errorText: { fontSize: 11, color: colors.destructive, marginTop: 4, marginLeft: 52 },
    hint: {
      fontSize: 12,
      color: colors.mutedForeground,
      textAlign: "center",
      marginTop: 24,
      lineHeight: 18,
    },
  });

  const inputProps = (field: keyof typeof form, label: string, icon: string, opts?: {
    keyboardType?: "default" | "email-address" | "phone-pad";
    autoCapitalize?: "none" | "sentences" | "words";
    multiline?: boolean;
    last?: boolean;
  }) => ({
    style: [s.field, opts?.last && s.fieldLast],
    children: (
      <>
        <Text style={s.fieldIcon}>{icon}</Text>
        <View style={s.fieldInner}>
          <Text style={s.fieldLabel}>{label}</Text>
          <TextInput
            value={form[field]}
            onChangeText={v => {
              setForm(prev => ({ ...prev, [field]: v }));
              if (errors[field]) setErrors(prev => ({ ...prev, [field]: "" }));
            }}
            style={s.fieldInput}
            placeholder={`Enter ${label.toLowerCase()}`}
            placeholderTextColor={colors.mutedForeground}
            keyboardType={opts?.keyboardType ?? "default"}
            autoCapitalize={opts?.autoCapitalize ?? "sentences"}
            autoCorrect={false}
            multiline={opts?.multiline}
            numberOfLines={opts?.multiline ? 3 : 1}
          />
        </View>
      </>
    ),
  });

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Text style={{ fontSize: 18, color: colors.foreground }}>‹</Text>
        </Pressable>
        <Text style={s.headerTitle}>Edit Profile</Text>
        <Pressable style={s.saveBtn} onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : (
            <Text style={s.saveBtnText}>Save</Text>
          )}
        </Pressable>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={s.sectionLabel}>Personal Info</Text>
        <View style={s.fieldGroup}>
          <View {...inputProps("name", "First Name", "👤", { autoCapitalize: "words" })} />
          {errors.name ? <Text style={s.errorText}>{errors.name}</Text> : null}
          <View {...inputProps("lastName", "Last Name", "👤", { autoCapitalize: "words", last: false })} />
        </View>

        <Text style={s.sectionLabel}>Contact</Text>
        <View style={s.fieldGroup}>
          <View {...inputProps("email", "Email Address", "✉️", { keyboardType: "email-address", autoCapitalize: "none" })} />
          {errors.email ? <Text style={s.errorText}>{errors.email}</Text> : null}
          <View {...inputProps("mobile", "Phone Number", "📱", { keyboardType: "phone-pad", last: false })} />
          {errors.mobile ? <Text style={s.errorText}>{errors.mobile}</Text> : null}
        </View>

        <Text style={s.sectionLabel}>Address</Text>
        <View style={s.fieldGroup}>
          <View {...inputProps("address", "Address", "📍", { multiline: true, last: true })} />
        </View>

        <Text style={s.hint}>
          Your information is stored securely and{"\n"}only used to personalise your experience.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
