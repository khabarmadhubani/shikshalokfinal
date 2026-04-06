import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const FALLBACK_POLICY = `Privacy Policy

1. Information We Collect
We collect information you provide directly to us, such as your name, email address, and any other information you choose to provide when you create an account, enroll in courses, or contact us for support.

2. How We Use Your Information
We use the information we collect to:
• Provide, maintain, and improve our services
• Process transactions and send related information
• Send you technical notices and support messages
• Respond to your comments and questions

3. Information Sharing
We do not sell, trade, or otherwise transfer your personal information to third parties without your consent, except as described in this policy.

4. Data Security
We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.

5. Your Rights
You have the right to access, correct, or delete your personal information at any time. Contact us to exercise these rights.

6. Cookies
We use cookies and similar tracking technologies to track activity on our service and hold certain information to improve your experience.

7. Changes to This Policy
We may update this privacy policy from time to time. We will notify you of any changes by posting the new policy on this page.

8. Contact Us
If you have any questions about this Privacy Policy, please contact us through the Help & Support section.`;

export default function PrivacyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { appSettings } = useApp();
  const appName = appSettings.platformName || "ShikshaLok";
  const policy = appSettings.privacyPolicy || FALLBACK_POLICY;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={{ fontSize: 22, color: colors.primary }}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Privacy Policy</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.badge, { backgroundColor: colors.primary + "15" }]}>
            <Text style={{ fontSize: 18 }}>🔒</Text>
            <Text style={[styles.badgeText, { color: colors.primary }]}>Your Privacy Matters</Text>
          </View>

          <Text style={[styles.policy, { color: colors.foreground }]}>{policy}</Text>

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
              © {new Date().getFullYear()} {appName} · All rights reserved
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.push("/help" as any)}
          style={[styles.helpBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Text style={{ fontSize: 18, marginRight: 10 }}>🎧</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.helpLabel, { color: colors.foreground }]}>Questions about your data?</Text>
            <Text style={[styles.helpSub, { color: colors.mutedForeground }]}>Contact our support team</Text>
          </View>
          <Text style={{ fontSize: 16, color: colors.mutedForeground }}>›</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "700" },
  content: { padding: 20 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 16,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.06)",
  },
  badgeText: { fontSize: 14, fontWeight: "700" },
  policy: {
    fontSize: 13.5,
    lineHeight: 22,
    padding: 20,
    fontFamily: "System",
  },
  footer: {
    borderTopWidth: 1,
    padding: 16,
  },
  footerText: { fontSize: 12, textAlign: "center" },
  helpBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  helpLabel: { fontSize: 14, fontWeight: "600" },
  helpSub: { fontSize: 12, marginTop: 2 },
});
