import { router } from "expo-router";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface LinkRowProps {
  emoji: string;
  label: string;
  sub?: string;
  onPress: () => void;
  color?: string;
}

function LinkRow({ emoji, label, sub, onPress, color }: LinkRowProps) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={{ fontSize: 20, marginRight: 12 }}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, { color: color ?? colors.foreground }]}>{label}</Text>
        {sub ? <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>{sub}</Text> : null}
      </View>
      <Text style={{ fontSize: 16, color: colors.mutedForeground }}>›</Text>
    </Pressable>
  );
}

export default function HelpScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { appSettings } = useApp();
  const appName = appSettings.platformName || "ShikshaLok";

  const hasContact = appSettings.contactPhone || appSettings.contactEmail || appSettings.contactAddress;
  const hasSocial = appSettings.facebookUrl || appSettings.instagramUrl || appSettings.youtubeUrl ||
    appSettings.twitterUrl || appSettings.whatsappNumber || appSettings.telegramUrl;
  const hasStore = appSettings.playStoreUrl || appSettings.appStoreUrl;

  const open = (url: string) => {
    if (url) Linking.openURL(url).catch(() => {});
  };

  const openWhatsApp = () => {
    if (!appSettings.whatsappNumber) return;
    const num = appSettings.whatsappNumber.replace(/\D/g, "");
    Linking.openURL(`https://wa.me/${num}`).catch(() => {});
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={{ fontSize: 22, color: colors.primary }}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Help & Support</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>

        {/* Contact Details */}
        {hasContact && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Contact Us</Text>
            {appSettings.contactPhone ? (
              <LinkRow
                emoji="📞"
                label="Call Support"
                sub={appSettings.contactPhone}
                onPress={() => Linking.openURL(`tel:${appSettings.contactPhone}`)}
                color={colors.primary}
              />
            ) : null}
            {appSettings.contactEmail ? (
              <LinkRow
                emoji="✉️"
                label="Email Support"
                sub={appSettings.contactEmail}
                onPress={() => Linking.openURL(`mailto:${appSettings.contactEmail}`)}
                color={colors.primary}
              />
            ) : null}
            {appSettings.contactAddress ? (
              <View style={[styles.addressCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={{ fontSize: 20, marginBottom: 6 }}>📍</Text>
                <Text style={[styles.addressLabel, { color: colors.mutedForeground }]}>Office Address</Text>
                <Text style={[styles.addressText, { color: colors.foreground }]}>{appSettings.contactAddress}</Text>
              </View>
            ) : null}
          </>
        )}

        {/* Social Media */}
        {hasSocial && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Follow Us</Text>
            {appSettings.whatsappNumber ? (
              <LinkRow emoji="💬" label="WhatsApp" sub="Chat with us on WhatsApp" onPress={openWhatsApp} color="#25D366" />
            ) : null}
            {appSettings.telegramUrl ? (
              <LinkRow emoji="✈️" label="Telegram" sub="Join our Telegram channel" onPress={() => open(appSettings.telegramUrl)} color="#0088CC" />
            ) : null}
            {appSettings.facebookUrl ? (
              <LinkRow emoji="📘" label="Facebook" sub="Like our page" onPress={() => open(appSettings.facebookUrl)} />
            ) : null}
            {appSettings.instagramUrl ? (
              <LinkRow emoji="📸" label="Instagram" sub="Follow us on Instagram" onPress={() => open(appSettings.instagramUrl)} />
            ) : null}
            {appSettings.youtubeUrl ? (
              <LinkRow emoji="📺" label="YouTube" sub="Watch our tutorials" onPress={() => open(appSettings.youtubeUrl)} color="#FF0000" />
            ) : null}
            {appSettings.twitterUrl ? (
              <LinkRow emoji="🐦" label="X (Twitter)" sub="Follow us on X" onPress={() => open(appSettings.twitterUrl)} />
            ) : null}
          </>
        )}

        {/* App Store Links */}
        {hasStore && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Download the App</Text>
            {appSettings.playStoreUrl ? (
              <LinkRow emoji="🤖" label="Google Play Store" sub={`Download ${appName} for Android`} onPress={() => open(appSettings.playStoreUrl)} color="#01875F" />
            ) : null}
            {appSettings.appStoreUrl ? (
              <LinkRow emoji="🍎" label="Apple App Store" sub={`Download ${appName} for iOS`} onPress={() => open(appSettings.appStoreUrl)} color={colors.foreground} />
            ) : null}
          </>
        )}

        {/* Fallback when nothing is configured */}
        {!hasContact && !hasSocial && !hasStore && (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ fontSize: 40, marginBottom: 12 }}>🎧</Text>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>We're here to help</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Contact information will appear here once the admin configures it.
            </Text>
          </View>
        )}

        {/* Privacy link */}
        <View style={{ marginTop: 16 }}>
          <Pressable onPress={() => router.push("/privacy" as any)} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ fontSize: 20, marginRight: 12 }}>🔒</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: colors.foreground }]}>Privacy Policy</Text>
              <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>Read our privacy & data policy</Text>
            </View>
            <Text style={{ fontSize: 16, color: colors.mutedForeground }}>›</Text>
          </Pressable>
        </View>

        <Text style={[styles.version, { color: colors.mutedForeground }]}>
          {appName} · All rights reserved
        </Text>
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
  content: { paddingHorizontal: 20, paddingTop: 20 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 10,
    marginTop: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  rowLabel: { fontSize: 14, fontWeight: "600" },
  rowSub: { fontSize: 12, marginTop: 2 },
  addressCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  addressLabel: { fontSize: 11, fontWeight: "600", marginBottom: 4, textTransform: "uppercase" },
  addressText: { fontSize: 14, lineHeight: 20 },
  emptyCard: {
    padding: 32,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    marginTop: 20,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  emptySub: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  version: { fontSize: 12, textAlign: "center", marginTop: 32 },
});
