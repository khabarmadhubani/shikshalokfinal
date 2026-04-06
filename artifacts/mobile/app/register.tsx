import React, { useState, useEffect } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp, type RegisterData } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function RegisterScreen() {
  const { register, appSettings, refreshSettings } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const primary = appSettings.appPrimaryColor || "#7B61FF";
  const appName = appSettings.platformName || "ShikshaLok";
  const logoUrl = appSettings.logoUrl || appSettings.appIconUrl || "";
  const heroTagline = appSettings.loginHeroTagline || "Learn, Grow, Succeed";
  const heroGradFrom = appSettings.loginHeroGradientFrom || primary;
  const heroGradTo = appSettings.loginHeroGradientTo || "#9B8DFF";
  const heroImageUrl = appSettings.loginHeroImageUrl || "";

  useEffect(() => {
    refreshSettings();
  }, []);

  const [form, setForm] = useState<RegisterData>({
    name: "",
    lastName: "",
    email: "",
    mobile: "",
    password: "",
    role: "student",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const set = (key: keyof RegisterData) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const handleRegister = async () => {
    if (!form.name.trim() || !form.lastName.trim()) {
      Alert.alert("Missing Info", "Please enter your first and last name.");
      return;
    }
    if (!form.email.trim()) {
      Alert.alert("Missing Info", "Please enter your email address.");
      return;
    }
    if (!form.mobile.trim()) {
      Alert.alert("Missing Info", "Please enter your mobile number.");
      return;
    }
    if (!form.password) {
      Alert.alert("Missing Info", "Please enter a password.");
      return;
    }
    if (form.password !== confirmPassword) {
      Alert.alert("Password Mismatch", "Passwords do not match. Please re-enter.");
      return;
    }
    if (form.password.length < 6) {
      Alert.alert("Weak Password", "Password must be at least 6 characters.");
      return;
    }
    if (form.role === "educator" && !form.qualification?.trim()) {
      Alert.alert("Missing Info", "Please enter your qualification.");
      return;
    }

    setLoading(true);
    const result = await register(form);
    setLoading(false);

    if (result.ok) {
      if (result.requireEmailOtp || result.requireMobileOtp) {
        router.replace({
          pathname: "/otp-verify",
          params: {
            email: form.email,
            mobile: form.mobile,
            requireEmailOtp: String(result.requireEmailOtp ?? false),
            requireMobileOtp: String(result.requireMobileOtp ?? false),
          },
        });
      } else {
        router.replace("/(tabs)");
      }
    } else {
      Alert.alert("Registration Failed", result.error ?? "Please try again.");
    }
  };

  const Field = ({
    label,
    value,
    onChangeText,
    keyboardType,
    placeholder,
    secureTextEntry,
    autoCapitalize,
  }: {
    label: string;
    value: string;
    onChangeText: (t: string) => void;
    keyboardType?: "default" | "email-address" | "numeric" | "phone-pad";
    placeholder?: string;
    secureTextEntry?: boolean;
    autoCapitalize?: "none" | "words" | "sentences";
  }) => (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ?? label}
        placeholderTextColor="#555"
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize ?? "none"}
        autoCorrect={false}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section — mirrors login.tsx */}
        {heroImageUrl ? (
          <Image
            source={{ uri: heroImageUrl }}
            style={styles.hero}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={[heroGradFrom, heroGradTo]}
            style={styles.hero}
          >
            <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { position: "absolute", top: insets.top + 10, left: 20 }]}>
              <Text style={[styles.backText, { color: "rgba(255,255,255,0.9)" }]}>← Back</Text>
            </TouchableOpacity>
            <View style={[styles.heroLogo, logoUrl ? { backgroundColor: "transparent" } : {}]}>
              {logoUrl ? (
                <Image source={{ uri: logoUrl }} style={{ width: 70, height: 70, borderRadius: 20 }} resizeMode="contain" />
              ) : (
                <Text style={{ fontSize: 28, fontWeight: "900", color: "white" }}>{appName.charAt(0).toUpperCase()}</Text>
              )}
            </View>
            <Text style={styles.heroAppName}>{appName}</Text>
            {heroTagline ? <Text style={styles.heroTagline}>{heroTagline}</Text> : null}
          </LinearGradient>
        )}

        <View style={styles.container}>

        <View style={styles.form}>
          {/* Role Selector */}
          <Text style={styles.sectionLabel}>I am a</Text>
          <View style={styles.roleRow}>
            {(["student", "educator"] as const).map(r => {
              const isActive = form.role === r;
              return (
                <TouchableOpacity
                  key={r}
                  onPress={() => setForm(prev => ({ ...prev, role: r, qualification: r === "student" ? "" : prev.qualification }))}
                  style={[
                    styles.roleBtn,
                    isActive && { backgroundColor: primary, borderColor: primary },
                  ]}
                  activeOpacity={0.8}
                >
                  <Text style={styles.roleIcon}>{r === "student" ? "🎓" : "👨‍🏫"}</Text>
                  <Text style={[styles.roleLabel, isActive && { color: "#FFF", fontWeight: "700" }]}>
                    {r === "student" ? "Student" : "Educator"}
                  </Text>
                  <Text style={[styles.roleDesc, isActive && { color: "rgba(255,255,255,0.7)" }]}>
                    {r === "student" ? "I want to learn" : "I want to teach"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Personal Details</Text>
          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Field
                label="First Name *"
                value={form.name}
                onChangeText={set("name")}
                placeholder="First name"
                autoCapitalize="words"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Last Name *"
                value={form.lastName}
                onChangeText={set("lastName")}
                placeholder="Last name"
                autoCapitalize="words"
              />
            </View>
          </View>

          <Field
            label="Email Address *"
            value={form.email}
            onChangeText={set("email")}
            keyboardType="email-address"
            placeholder="you@example.com"
          />

          <Field
            label="Mobile Number *"
            value={form.mobile}
            onChangeText={set("mobile")}
            keyboardType="phone-pad"
            placeholder="10-digit mobile number"
          />

          {form.role === "educator" && (
            <Field
              label="Qualification *"
              value={form.qualification ?? ""}
              onChangeText={set("qualification")}
              placeholder="e.g. M.Sc. Physics, B.Ed, PhD"
              autoCapitalize="words"
            />
          )}

          <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Security</Text>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Password *</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                value={form.password}
                onChangeText={set("password")}
                placeholder="At least 6 characters"
                placeholderTextColor="#555"
                secureTextEntry={!showPass}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                onPress={() => setShowPass(v => !v)}
                style={styles.eyeBtn}
              >
                <Text style={styles.eyeText}>{showPass ? "🙈" : "👁"}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Field
            label="Confirm Password *"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter password"
            secureTextEntry={!showPass}
          />

          <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Address (Optional)</Text>

          <Field
            label="Street Address"
            value={form.address ?? ""}
            onChangeText={set("address")}
            placeholder="House / Street"
            autoCapitalize="sentences"
          />

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Field
                label="City"
                value={form.city ?? ""}
                onChangeText={set("city")}
                placeholder="City"
                autoCapitalize="words"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="State"
                value={form.state ?? ""}
                onChangeText={set("state")}
                placeholder="State"
                autoCapitalize="words"
              />
            </View>
          </View>

          <Field
            label="Pincode"
            value={form.pincode ?? ""}
            onChangeText={set("pincode")}
            keyboardType="numeric"
            placeholder="6-digit pincode"
          />
        </View>

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: primary }, loading && { opacity: 0.7 }]}
          onPress={handleRegister}
          disabled={loading}
          activeOpacity={0.85}
        >
          <Text style={styles.btnText}>{loading ? "Creating Account..." : "Create Account"}</Text>
        </TouchableOpacity>

        <View style={styles.loginRow}>
          <Text style={styles.loginText}>Already have an account?</Text>
          <TouchableOpacity onPress={() => router.replace("/login")}>
            <Text style={[styles.loginLink, { color: primary }]}> Sign In</Text>
          </TouchableOpacity>
        </View>
        </View>{/* end styles.container */}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingTop: 60,
    paddingBottom: 36,
    paddingHorizontal: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  heroLogo: {
    width: 70,
    height: 70,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  heroAppName: {
    fontSize: 26,
    fontWeight: "900",
    color: "white",
    letterSpacing: -0.5,
  },
  heroTagline: {
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
  },
  backBtn: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  backText: {
    color: "#888",
    fontSize: 15,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  form: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#666",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
  },
  fieldWrap: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#AAA",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#1A1A2E",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#FFF",
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#2A2A3E",
  },
  passwordRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  eyeBtn: {
    padding: 8,
    backgroundColor: "#1A1A2E",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2A2A3E",
    justifyContent: "center",
    alignItems: "center",
  },
  eyeText: {
    fontSize: 16,
  },
  btn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 20,
  },
  btnText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  loginText: {
    color: "#888",
    fontSize: 14,
  },
  loginLink: {
    fontSize: 14,
    fontWeight: "700",
  },
  roleRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 4,
  },
  roleBtn: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#2A2A3E",
    backgroundColor: "#1A1A2E",
    alignItems: "center",
    gap: 4,
  },
  roleIcon: {
    fontSize: 26,
    marginBottom: 2,
  },
  roleLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#CCC",
  },
  roleDesc: {
    fontSize: 11,
    color: "#666",
  },
});
