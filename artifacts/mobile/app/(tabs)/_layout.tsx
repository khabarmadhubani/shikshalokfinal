import { BlurView } from "expo-blur";
import { Tabs, usePathname, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BackHandler,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";

const INACTIVE_COLOR = "#666";

interface TabConfig {
  key: string;
  label: string;
  icon: string;
  visible: boolean;
}

const DEFAULT_TAB_ORDER = ["index", "courses", "learn", "tests", "qbank", "profile"];
const DEFAULT_LABELS: Record<string, string> = {
  index:   "Home",
  courses: "Courses",
  learn:   "Learn",
  tests:   "Tests",
  qbank:   "QBank",
  profile: "Profile",
};
const DEFAULT_ICONS: Record<string, string> = {
  index:   "🏠",
  courses: "📚",
  learn:   "▶️",
  tests:   "📝",
  qbank:   "🧠",
  profile: "👤",
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";
  const { appSettings, isLoggedIn, isLoading } = useApp();
  const pathname = usePathname();
  const router = useRouter();

  // Redirect to login when not authenticated (covers session expiry + fresh open)
  useEffect(() => {
    if (isLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
    }
  }, [isLoggedIn, isLoading]);

  // ── Tab history stack + exit confirmation ────────────────────────────────
  const [showExitModal, setShowExitModal] = useState(false);

  // Keeps real visit history: ["/" , "/courses", "/learn", ...]
  const tabHistory = useRef<string[]>(["/"]);
  // Flag set to true when WE navigate back, so we don't push that into history
  const isGoingBack = useRef(false);

  // Track every tab change → push to history (unless it was our own back-nav)
  useEffect(() => {
    if (isGoingBack.current) {
      isGoingBack.current = false;
      return;
    }
    const last = tabHistory.current[tabHistory.current.length - 1];
    if (last !== pathname) {
      tabHistory.current = [...tabHistory.current, pathname];
    }
  }, [pathname]);

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (tabHistory.current.length > 1) {
        // Pop current tab and go to the one before it
        const next = tabHistory.current.slice(0, -1);
        const prevTab = next[next.length - 1];
        tabHistory.current = next;
        isGoingBack.current = true;
        router.navigate(prevTab as any);
        return true;
      }
      // History is just ["/"] — user is at root, show exit popup
      setShowExitModal(true);
      return true;
    });

    return () => subscription.remove();
  }, []);

  const tabBarHeight = isWeb ? 84 : 60 + insets.bottom;
  const tabBarPaddingBottom = isWeb ? 14 : insets.bottom + 6;
  const activeColor = appSettings.appPrimaryColor || "#7B61FF";

  const tabsConfig = useMemo<TabConfig[]>(() => {
    try {
      const parsed = JSON.parse(appSettings.tabsConfig);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      /* fall through */
    }
    return DEFAULT_TAB_ORDER.map(k => ({ key: k, label: DEFAULT_LABELS[k] ?? k, icon: DEFAULT_ICONS[k] ?? "", visible: true }));
  }, [appSettings.tabsConfig]);

  const getTabOptions = (key: string) => {
    const cfg = tabsConfig.find(t => t.key === key);
    const label = cfg?.label ?? DEFAULT_LABELS[key] ?? key;
    const icon = cfg?.icon ?? DEFAULT_ICONS[key] ?? "";
    const visible = cfg ? cfg.visible : true;

    const tabFontWeight = appSettings.tabFontWeight ?? "normal";
    const activeFW = tabFontWeight === "bold" ? "900" : "700";
    const inactiveFW = tabFontWeight === "bold" ? "700" : "500";

    return {
      title: label,
      href: visible ? undefined : null,
      tabBarLabel: ({ focused }: { focused: boolean }) => (
        <Text style={{
          fontSize: 10,
          fontWeight: focused ? activeFW : inactiveFW,
          color: focused ? activeColor : INACTIVE_COLOR,
          marginTop: 2,
        }}>
          {label}
        </Text>
      ),
      tabBarIcon: ({ focused }: { focused: boolean }) => (
        <Text style={{
          fontSize: 20,
          lineHeight: 24,
          opacity: focused ? 1 : 0.55,
        }}>
          {icon}
        </Text>
      ),
    } as ReturnType<typeof getTabOptions>;
  };

  return (
    <>
      {/* ── Exit confirmation modal ─────────────────────────────────────── */}
      <Modal
        visible={showExitModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExitModal(false)}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Icon */}
            <View style={styles.modalIconWrap}>
              <Text style={styles.modalIcon}>🚪</Text>
            </View>

            {/* Title */}
            <Text style={styles.modalTitle}>Exit App?</Text>

            {/* Body */}
            <Text style={styles.modalBody}>
              Are you sure you want to exit ShikshaLok?{"\n"}
              Your progress is always saved.
            </Text>

            {/* Buttons */}
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={() => setShowExitModal(false)}
              >
                <Text style={styles.modalBtnCancelText}>Stay</Text>
              </Pressable>

              <Pressable
                style={[styles.modalBtn, { backgroundColor: activeColor }]}
                onPress={() => {
                  setShowExitModal(false);
                  BackHandler.exitApp();
                }}
              >
                <Text style={styles.modalBtnExitText}>Exit</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Main tab navigator ──────────────────────────────────────────── */}
      <Tabs
        screenOptions={{
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: INACTIVE_COLOR,
        headerShown: false,
        tabBarShowLabel: true,
        tabBarShowIcon: true,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: isIOS ? "transparent" : "#0D0D1A",
          borderTopWidth: 0,
          elevation: 10,
          height: tabBarHeight,
          paddingBottom: tabBarPaddingBottom,
          paddingTop: 6,
        },
        tabBarItemStyle: {
          gap: 2,
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView intensity={90} tint="dark" style={StyleSheet.absoluteFill} />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: "#0D0D1A" }]} />
          ),
      }}
    >
      <Tabs.Screen name="index" options={getTabOptions("index")} />
      <Tabs.Screen name="courses" options={getTabOptions("courses")} />
      <Tabs.Screen name="learn" options={getTabOptions("learn")} />
      <Tabs.Screen name="tests" options={getTabOptions("tests")} />
      <Tabs.Screen name="qbank" options={getTabOptions("qbank")} />
      <Tabs.Screen name="profile" options={getTabOptions("profile")} />
    </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  // ── Exit modal ──────────────────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.72)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  modalCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#1A1A2E",
    borderRadius: 24,
    paddingVertical: 32,
    paddingHorizontal: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  modalIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.07)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  modalIcon: {
    fontSize: 30,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  modalBody: {
    fontSize: 14,
    color: "#94A3B8",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 28,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnCancel: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  modalBtnCancelText: {
    color: "#CBD5E1",
    fontSize: 15,
    fontWeight: "600",
  },
  modalBtnExitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
