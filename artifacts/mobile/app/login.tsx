import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState, useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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

export default function LoginScreen() {
  const colors = useColors();
  const { login, appSettings, settingsLoaded, refreshSettings } = useApp();

  useEffect(() => {
    refreshSettings();
  }, []);
  const appName = appSettings.platformName || "ShikshaLok";
  const logoUrl = appSettings.logoUrl || appSettings.appIconUrl || "";
  const heroTagline = appSettings.loginHeroTagline || "Learn, Grow, Succeed";
  const heroHeading = appSettings.loginHeroHeading || "Welcome back";
  const heroSubheading = appSettings.loginHeroSubheading || "Sign in to continue learning";
  const heroImageUrl = appSettings.loginHeroImageUrl || "";
  const heroGradFrom = appSettings.loginHeroGradientFrom || colors.primary;
  const heroGradTo = appSettings.loginHeroGradientTo || "#9B8DFF";
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!settingsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: "#08080f", justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#7B61FF" />
      </View>
    );
  }

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter email and password");
      return;
    }
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (result.otpPending) {
        router.push({
          pathname: "/otp-verify",
          params: {
            email: result.userEmail ?? email,
            mobile: result.userMobile ?? "",
            requireEmailOtp: result.requireEmailOtp ? "true" : "false",
            requireMobileOtp: result.requireMobileOtp ? "true" : "false",
            userId: result.userId ?? "",
            mode: "login",
          },
        });
      } else {
        router.replace("/(tabs)");
      }
    } else {
      Alert.alert("Sign In Failed", result.error ?? "Please try again.");
    }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { flexGrow: 1 },
    gradient: {
      paddingTop: insets.top + 30,
      paddingBottom: 40,
      paddingHorizontal: 28,
      alignItems: "center",
    },
    logo: {
      width: 70,
      height: 70,
      borderRadius: 20,
      backgroundColor: "rgba(255,255,255,0.2)",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    appName: {
      fontSize: 28,
      fontWeight: "900",
      color: "white",
      letterSpacing: -0.5,
    },
    tagline: {
      fontSize: 14,
      color: "rgba(255,255,255,0.8)",
      marginTop: 4,
    },
    form: {
      flex: 1,
      padding: 28,
      paddingTop: 32,
    },
    heading: {
      fontSize: 24,
      fontWeight: "800",
      color: colors.foreground,
      marginBottom: 6,
    },
    subheading: {
      fontSize: 14,
      color: colors.mutedForeground,
      marginBottom: 28,
    },
    label: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.foreground,
      marginBottom: 6,
    },
    inputWrap: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1.5,
      borderColor: colors.border,
      paddingHorizontal: 14,
      marginBottom: 18,
    },
    input: {
      flex: 1,
      height: 50,
      fontSize: 15,
      color: colors.foreground,
    },
    btn: {
      height: 52,
      borderRadius: colors.radius,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
    },
    btnText: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.primaryForeground,
    },
    signupRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      marginTop: 24,
    },
    signupText: {
      fontSize: 14,
      color: colors.mutedForeground,
    },
    signupLink: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.primary,
      marginLeft: 4,
    },
  });

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView style={s.container} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {heroImageUrl ? (
          <Image
            source={{ uri: heroImageUrl }}
            style={s.gradient}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={[heroGradFrom, heroGradTo]}
            style={s.gradient}
          >
            <View style={[s.logo, logoUrl ? { backgroundColor: "transparent" } : {}]}>
              {logoUrl ? (
                <Image source={{ uri: logoUrl }} style={{ width: 70, height: 70, borderRadius: 20 }} resizeMode="contain" />
              ) : (
                <Text style={{ fontSize: 28, fontWeight: "900", color: "white" }}>{appName.charAt(0).toUpperCase()}</Text>
              )}
            </View>
            <Text style={s.appName}>{appName}</Text>
            {heroTagline ? <Text style={s.tagline}>{heroTagline}</Text> : null}
          </LinearGradient>
        )}

        <View style={s.form}>
          {heroHeading ? <Text style={s.heading}>{heroHeading}</Text> : null}
          {heroSubheading ? <Text style={s.subheading}>{heroSubheading}</Text> : null}

          <Text style={s.label}>Email</Text>
          <View style={s.inputWrap}>
            <TextInput
              style={s.input}
              placeholder="your@email.com"
              placeholderTextColor={colors.mutedForeground}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <Text style={s.label}>Password</Text>
          <View style={s.inputWrap}>
            <TextInput
              style={s.input}
              placeholder="Enter password"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
            />
            <Pressable onPress={() => setShowPass((p) => !p)} style={{ paddingHorizontal: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: colors.mutedForeground }}>
                {showPass ? "Hide" : "Show"}
              </Text>
            </Pressable>
          </View>

          <Pressable style={s.btn} onPress={handleLogin} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={s.btnText}>Sign In</Text>
            )}
          </Pressable>

          <View style={s.signupRow}>
            <Text style={s.signupText}>New to {appName}?</Text>
            <Pressable onPress={() => router.push("/register")}>
              <Text style={s.signupLink}>Create Account</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
