import React, { useState, useRef, useEffect } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColors } from "@/hooks/useColors";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

export default function OtpVerifyScreen() {
  const colors = useColors();
  const params = useLocalSearchParams<{
    email: string;
    mobile: string;
    requireEmailOtp: string;
    requireMobileOtp: string;
    userId?: string;
    mode?: string;
  }>();

  const requireEmailOtp = params.requireEmailOtp === "true";
  const requireMobileOtp = params.requireMobileOtp === "true";
  const isLoginMode = params.mode === "login";

  const [step, setStep] = useState<"email" | "mobile">(requireEmailOtp ? "email" : "mobile");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const identifier = step === "email" ? params.email : params.mobile;
  const otpString = otp.join("");
  const isComplete = otpString.length === 6;

  useEffect(() => {
    sendOtp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const sendOtp = async () => {
    setSending(true);
    setDevOtp(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, type: step }),
      });
      const body = await res.json() as Record<string, unknown>;
      if (body.devOtp) setDevOtp(String(body.devOtp));
    } catch {
      Alert.alert("Error", "Could not send OTP. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleChange = (val: string, idx: number) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[idx] = digit;
    setOtp(next);
    if (digit && idx < 5) inputRefs.current[idx + 1]?.focus();
    if (!digit && idx > 0) inputRefs.current[idx - 1]?.focus();
  };

  const completeFinalStep = async () => {
    if (isLoginMode && params.userId) {
      try {
        const res = await fetch(`${API_BASE}/api/auth/complete-login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: params.userId }),
        });
        const data = await res.json() as Record<string, unknown>;
        if (!res.ok) {
          Alert.alert("Login Error", String(data.error ?? "Could not complete login."));
          return;
        }
        const user = {
          id: String(data.id),
          name: String(data.name),
          lastName: String(data.lastName ?? ""),
          email: String(data.email),
          mobile: String(data.mobile ?? ""),
          role: String(data.role),
          xp: Number(data.xp ?? 0),
          level: Number(data.level ?? 1),
          streakDays: Number(data.streakDays ?? 0),
        };
        await AsyncStorage.setItem("user", JSON.stringify(user));
        if (data.sessionToken) {
          await AsyncStorage.setItem("sessionToken", String(data.sessionToken));
        }
      } catch {
        Alert.alert("Error", "Network error during login completion.");
        return;
      }
    }
    router.replace("/(tabs)");
  };

  const handleVerify = async () => {
    if (!isComplete) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, type: step, otp: otpString }),
      });
      const body = await res.json() as Record<string, unknown>;
      if (!res.ok) {
        Alert.alert("Invalid OTP", String(body.error ?? "Please try again."));
        return;
      }
      if (step === "email" && requireMobileOtp) {
        setStep("mobile");
        setOtp(["", "", "", "", "", ""]);
        setTimeout(() => inputRefs.current[0]?.focus(), 300);
      } else {
        await completeFinalStep();
      }
    } catch {
      Alert.alert("Error", "Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    inner: { flex: 1, padding: 28, paddingTop: 80, alignItems: "center" },
    icon: { fontSize: 48, marginBottom: 20 },
    title: { fontSize: 24, fontWeight: "800", color: colors.foreground, textAlign: "center", marginBottom: 8 },
    sub: { fontSize: 14, color: colors.mutedForeground, textAlign: "center", lineHeight: 22, marginBottom: 6 },
    target: { fontSize: 14, fontWeight: "700", color: colors.primary, textAlign: "center", marginBottom: 36 },
    devBox: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
      marginBottom: 28,
      alignItems: "center",
      width: "100%",
    },
    devLabel: { fontSize: 10, fontWeight: "700", color: colors.mutedForeground, letterSpacing: 1.2, marginBottom: 4 },
    devOtp: { fontSize: 28, fontWeight: "900", color: colors.primary, letterSpacing: 8 },
    otpRow: { flexDirection: "row", gap: 10, marginBottom: 36 },
    otpBox: {
      width: 46,
      height: 56,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.card,
      fontSize: 24,
      fontWeight: "800",
      color: colors.foreground,
      textAlign: "center",
    },
    otpBoxFilled: { borderColor: colors.primary },
    btn: {
      width: "100%",
      height: 52,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    btnDisabled: { opacity: 0.5 },
    btnText: { fontSize: 16, fontWeight: "700", color: colors.primaryForeground },
    resend: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
    resendText: { fontSize: 13, color: colors.mutedForeground },
    resendLink: { fontSize: 13, fontWeight: "700", color: colors.primary },
    steps: { flexDirection: "row", gap: 8, marginBottom: 36 },
    stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.muted },
    stepDotActive: { backgroundColor: colors.primary, width: 24 },
  });

  const totalSteps = (requireEmailOtp ? 1 : 0) + (requireMobileOtp ? 1 : 0);
  const currentStepNum = step === "email" ? 1 : requireEmailOtp ? 2 : 1;

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={s.inner}>
        {totalSteps > 1 && (
          <View style={s.steps}>
            {Array.from({ length: totalSteps }).map((_, i) => (
              <View key={i} style={[s.stepDot, i + 1 <= currentStepNum && s.stepDotActive]} />
            ))}
          </View>
        )}

        <Text style={s.icon}>{step === "email" ? "📧" : "📱"}</Text>
        <Text style={s.title}>Verify your {step === "email" ? "Email" : "Mobile"}</Text>
        <Text style={s.sub}>
          {sending ? "Sending OTP..." : `We sent a 6-digit code to your ${step === "email" ? "email address" : "mobile number"}`}
        </Text>
        <Text style={s.target} numberOfLines={1}>{identifier}</Text>

        {devOtp && (
          <View style={s.devBox}>
            <Text style={s.devLabel}>DEV MODE — OTP CODE</Text>
            <Text style={s.devOtp}>{devOtp}</Text>
          </View>
        )}

        <View style={s.otpRow}>
          {otp.map((digit, i) => (
            <TextInput
              key={i}
              ref={el => { inputRefs.current[i] = el; }}
              style={[s.otpBox, digit ? s.otpBoxFilled : null]}
              value={digit}
              onChangeText={val => handleChange(val, i)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
            />
          ))}
        </View>

        <Pressable style={[s.btn, (!isComplete || loading) && s.btnDisabled]} onPress={handleVerify} disabled={!isComplete || loading}>
          {loading ? <ActivityIndicator color="white" /> : (
            <Text style={s.btnText}>
              {step === "email" && requireMobileOtp ? "Verify & Continue" : "Verify & Enter App"}
            </Text>
          )}
        </Pressable>

        <View style={s.resend}>
          <Text style={s.resendText}>Didn't receive the code?</Text>
          <Pressable onPress={sendOtp} disabled={sending}>
            <Text style={s.resendLink}>{sending ? "Sending..." : "Resend OTP"}</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
