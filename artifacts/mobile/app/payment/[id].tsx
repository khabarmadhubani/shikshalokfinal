import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { API_BASE } from "@/lib/api";

type PaymentMethod = "upi" | "card" | "netbanking" | "wallet";

const PAYMENT_METHODS: { key: PaymentMethod; icon: string; label: string; sub: string }[] = [
  { key: "upi", icon: "U", label: "UPI", sub: "Google Pay, PhonePe, BHIM" },
  { key: "card", icon: "C", label: "Credit / Debit Card", sub: "Visa, Mastercard, RuPay" },
  { key: "netbanking", icon: "N", label: "Net Banking", sub: "All major banks supported" },
  { key: "wallet", icon: "W", label: "Wallets", sub: "Paytm, Amazon Pay, Mobikwik" },
];

interface ActiveGateway {
  id: string;
  name: string;
  displayName: string;
  keyId: string;
}

interface PaymentWebViewData {
  type: "success" | "failed" | "dismissed" | "error";
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  paymentIntentId?: string;
  message?: string;
  code?: string;
  description?: string;
}

export default function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { courses, enrollCourse, addXP, user } = useApp();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("upi");
  const [paying, setPaying] = useState(false);
  const [activeGateway, setActiveGateway] = useState<ActiveGateway | null | "loading">("loading");
  const [webViewUrl, setWebViewUrl] = useState<string | null>(null);
  const [webViewOrder, setWebViewOrder] = useState<{ orderId: string; amount: number } | null>(null);
  const webViewRef = useRef<WebView>(null);

  const course = courses.find((c) => c.id === id);

  useEffect(() => {
    fetch(`${API_BASE}/api/payments/active-gateway`)
      .then((r) => r.json())
      .then((data: { gateway: ActiveGateway | null }) => setActiveGateway(data.gateway))
      .catch(() => setActiveGateway(null));
  }, []);

  const handlePaymentSuccess = useCallback(async () => {
    if (!course) return;
    setWebViewUrl(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    enrollCourse(course.id);
    addXP(100);
    setPaying(false);
    Alert.alert(
      "Payment Successful!",
      `You've unlocked "${course.title}". Start learning now!`,
      [
        {
          text: "Start Learning",
          onPress: () => router.replace({ pathname: "/course/[id]", params: { id: course.id } }),
        },
      ]
    );
  }, [course, enrollCourse, addXP]);

  const handleWebViewMessage = useCallback(
    async (event: WebViewMessageEvent) => {
      let data: PaymentWebViewData;
      try {
        data = JSON.parse(event.nativeEvent.data) as PaymentWebViewData;
      } catch {
        return;
      }

      if (data.type === "success") {
        if (
          activeGateway &&
          typeof activeGateway === "object" &&
          activeGateway.id === "razorpay" &&
          data.razorpay_order_id
        ) {
          try {
            const verifyRes = await fetch(`${API_BASE}/api/payments/razorpay/verify`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: data.razorpay_order_id,
                razorpay_payment_id: data.razorpay_payment_id,
                razorpay_signature: data.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json()) as { verified: boolean; error?: string };
            if (!verifyData.verified) {
              setWebViewUrl(null);
              setPaying(false);
              Alert.alert("Verification Failed", "Payment could not be verified. Please contact support.");
              return;
            }
          } catch {
            setWebViewUrl(null);
            setPaying(false);
            Alert.alert("Error", "Could not verify payment. Please contact support.");
            return;
          }
        }
        await handlePaymentSuccess();
      } else if (data.type === "dismissed") {
        setWebViewUrl(null);
        setPaying(false);
      } else if (data.type === "failed" || data.type === "error") {
        setWebViewUrl(null);
        setPaying(false);
        Alert.alert("Payment Failed", data.description || data.message || "Please try again.");
      }
    },
    [activeGateway, handlePaymentSuccess]
  );

  // Web: listen to postMessage from Razorpay/Stripe iframe (react-native-webview is native-only)
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const handler = (event: MessageEvent) => {
      if (!event.data) return;
      let parsed: PaymentWebViewData;
      try {
        parsed = JSON.parse(typeof event.data === "string" ? event.data : JSON.stringify(event.data)) as PaymentWebViewData;
      } catch {
        return;
      }
      if (!parsed.type) return;
      const fakeEvent = { nativeEvent: { data: JSON.stringify(parsed) } } as WebViewMessageEvent;
      handleWebViewMessage(fakeEvent);
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [handleWebViewMessage]);

  const handleRazorpayPay = async () => {
    if (!course) return;
    if (typeof activeGateway !== "object" || !activeGateway) return;

    setPaying(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const payAmount = (course as any).discountedPrice ?? course.price;

    try {
      const res = await fetch(`${API_BASE}/api/payments/razorpay/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: payAmount,
          currency: "INR",
          courseId: course.id,
          courseTitle: course.title,
        }),
      });
      const orderData = (await res.json()) as {
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      };

      if (!res.ok || !orderData.orderId) {
        setPaying(false);
        Alert.alert("Error", orderData.error || "Could not create order. Check Razorpay settings.");
        return;
      }

      const params = new URLSearchParams({
        orderId: orderData.orderId,
        keyId: orderData.keyId ?? activeGateway.keyId,
        amount: String(orderData.amount ?? payAmount * 100),
        currency: orderData.currency ?? "INR",
        name: "ShikshaLok",
        description: course.title,
        prefill_name: user?.name ?? "",
        prefill_email: user?.email ?? "",
        prefill_contact: "",
      });

      setWebViewOrder({ orderId: orderData.orderId, amount: payAmount });
      setWebViewUrl(`${API_BASE}/api/payments/razorpay/checkout?${params.toString()}`);
    } catch (err) {
      setPaying(false);
      Alert.alert("Error", "Could not initiate payment. Please try again.");
    }
  };

  const handleStripePay = async () => {
    if (!course) return;
    if (typeof activeGateway !== "object" || !activeGateway) return;

    setPaying(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const payAmount = (course as any).discountedPrice ?? course.price;

    try {
      const res = await fetch(`${API_BASE}/api/payments/stripe/create-intent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: payAmount,
          currency: "inr",
          courseId: course.id,
        }),
      });
      const intentData = (await res.json()) as {
        clientSecret?: string;
        publishableKey?: string;
        error?: string;
      };

      if (!res.ok || !intentData.clientSecret) {
        setPaying(false);
        Alert.alert("Error", intentData.error || "Could not create Stripe intent. Check Stripe settings.");
        return;
      }

      const params = new URLSearchParams({
        clientSecret: intentData.clientSecret,
        publishableKey: intentData.publishableKey ?? activeGateway.keyId,
        amount: String(payAmount * 100),
        currency: "INR",
        courseTitle: course.title,
      });

      setWebViewUrl(`${API_BASE}/api/payments/stripe/checkout?${params.toString()}`);
    } catch {
      setPaying(false);
      Alert.alert("Error", "Could not initiate Stripe payment. Please try again.");
    }
  };

  const handlePay = async () => {
    const gw = typeof activeGateway === "object" ? activeGateway : null;
    if (!gw) {
      Alert.alert(
        "Payment Gateway Not Configured",
        "No payment gateway is active. Please go to the Admin Panel → Payment Gateways, add your Razorpay or Stripe API keys, and enable a gateway.",
        [{ text: "OK" }]
      );
      return;
    }
    if (gw.id === "razorpay") {
      await handleRazorpayPay();
    } else if (gw.id === "stripe") {
      await handleStripePay();
    } else {
      Alert.alert("Unsupported Gateway", `Gateway "${gw.name}" is not yet supported. Please enable Razorpay or Stripe.`);
    }
  };

  if (!course) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const payAmount = (course as any).discountedPrice ?? course.price;
  const hasRealDiscount = !!(course as any).discountedPrice && (course as any).discountedPrice < course.price;
  const originalPrice = hasRealDiscount ? course.price : Math.round(course.price * 1.25);
  const discount = originalPrice - payAmount;
  const discountPct = Math.round((discount / originalPrice) * 100);
  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top + 10;

  const gwLoading = activeGateway === "loading";
  const gwObj = typeof activeGateway === "object" ? activeGateway : null;
  const noGateway = !gwLoading && !gwObj;
  const payLabel =
    gwObj?.id === "razorpay"
      ? `Pay ₹${payAmount.toLocaleString()} via Razorpay`
      : gwObj?.id === "stripe"
      ? `Pay ₹${payAmount.toLocaleString()} via Stripe`
      : noGateway
      ? "Payment Gateway Not Configured"
      : `Pay ₹${payAmount.toLocaleString()}`;

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: topPad,
      paddingHorizontal: 16,
      paddingBottom: 12,
      gap: 12,
      backgroundColor: colors.background,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    backBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitle: { fontSize: 17, fontWeight: "700", color: colors.foreground },
    courseCard: {
      margin: 16,
      borderRadius: colors.radius,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
    },
    courseGradient: { height: 110, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
    courseTitle: { fontSize: 16, fontWeight: "800", color: "#fff", textAlign: "center", lineHeight: 22 },
    courseInstructor: { fontSize: 12, color: "rgba(255,255,255,0.8)", marginTop: 4, textAlign: "center" },
    courseInfoRow: {
      flexDirection: "row",
      backgroundColor: colors.card,
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 20,
    },
    courseInfoItem: { alignItems: "center", flex: 1 },
    courseInfoVal: { fontSize: 15, fontWeight: "800", color: colors.foreground },
    courseInfoLabel: { fontSize: 10, color: colors.mutedForeground, marginTop: 2, textTransform: "uppercase" },
    section: { marginHorizontal: 16, marginBottom: 16 },
    sectionTitle: { fontSize: 13, fontWeight: "700", color: colors.mutedForeground, marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5 },
    methodCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: 14,
      borderRadius: colors.radius,
      borderWidth: 2,
      marginBottom: 8,
    },
    methodIcon: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
    methodLabel: { fontSize: 14, fontWeight: "700" },
    methodSub: { fontSize: 11, marginTop: 2 },
    radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center", marginLeft: "auto" as const },
    radioDot: { width: 10, height: 10, borderRadius: 5 },
    priceBox: {
      backgroundColor: colors.card,
      marginHorizontal: 16,
      marginBottom: 16,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
    },
    priceRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
    priceLbl: { fontSize: 13, color: colors.mutedForeground },
    priceVal: { fontSize: 13, color: colors.foreground },
    priceValStrike: { fontSize: 13, color: colors.mutedForeground, textDecorationLine: "line-through" as const },
    priceValGreen: { fontSize: 13, fontWeight: "700", color: colors.success },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: 8 },
    totalRow: { flexDirection: "row", justifyContent: "space-between" },
    totalLbl: { fontSize: 15, fontWeight: "700", color: colors.foreground },
    totalVal: { fontSize: 18, fontWeight: "900", color: colors.foreground },
    bottomBar: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: insets.bottom + (Platform.OS === "web" ? 24 : 10),
      backgroundColor: colors.background,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 8,
    },
    guarantee: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
    guaranteeText: { fontSize: 11, color: colors.mutedForeground },
    payBtn: { height: 52, borderRadius: colors.radius, alignItems: "center", justifyContent: "center", overflow: "hidden" },
    payBtnText: { fontSize: 15, fontWeight: "800", color: "#fff" },
    gwBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 20,
      backgroundColor: colors.primary + "18",
      alignSelf: "center",
      marginBottom: 6,
    },
    gwBadgeText: { fontSize: 11, fontWeight: "700", color: colors.primary },
  });

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Text style={{ fontSize: 18, fontWeight: "900", color: colors.foreground }}>←</Text>
        </Pressable>
        <Text style={s.headerTitle}>Complete Purchase</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Course Card */}
        <View style={s.courseCard}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.courseGradient}
          >
            <View style={{
              position: "absolute", top: 10, right: 12,
              backgroundColor: "rgba(255,255,255,0.2)",
              paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
            }}>
              <Text style={{ fontSize: 10, fontWeight: "800", color: "#fff" }}>PREMIUM</Text>
            </View>
            <Text style={s.courseTitle} numberOfLines={2}>{course.title}</Text>
            <Text style={s.courseInstructor}>by {course.instructor}</Text>
          </LinearGradient>
          <View style={s.courseInfoRow}>
            <View style={s.courseInfoItem}>
              <Text style={s.courseInfoVal}>{course.rating}</Text>
              <Text style={s.courseInfoLabel}>Rating</Text>
            </View>
            <View style={s.courseInfoItem}>
              <Text style={s.courseInfoVal}>{course.studentsCount.toLocaleString()}</Text>
              <Text style={s.courseInfoLabel}>Students</Text>
            </View>
            <View style={s.courseInfoItem}>
              <Text style={s.courseInfoVal}>{course.duration}</Text>
              <Text style={s.courseInfoLabel}>Duration</Text>
            </View>
          </View>
        </View>

        {/* What you get */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>What's Included</Text>
          <View style={{
            backgroundColor: colors.card,
            borderRadius: colors.radius,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 12,
            gap: 8,
          }}>
            {[
              { icon: "V", label: "Full Video Lectures", sub: "Watch anytime, unlimited access" },
              { icon: "P", label: "PDF Study Material", sub: "Downloadable notes & resources" },
              { icon: "Q", label: "Practice Tests & Quizzes", sub: "Track your progress" },
              { icon: "C", label: "Certificate of Completion", sub: "Shareable on LinkedIn" },
              { icon: "L", label: "Lifetime Access", sub: "Including future updates" },
            ].map(({ icon, label, sub }) => (
              <View key={label} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: colors.primary + "18", alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontSize: 12, fontWeight: "800", color: colors.primary }}>{icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground }}>{label}</Text>
                  <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 1 }}>{sub}</Text>
                </View>
                <Text style={{ fontSize: 14, color: colors.success, fontWeight: "700" }}>✓</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Payment Method — only shown when no gateway or simulated */}
        {!gwObj && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Payment Method</Text>
            {PAYMENT_METHODS.map(({ key, icon, label, sub }) => {
              const isSelected = selectedMethod === key;
              return (
                <Pressable
                  key={key}
                  style={[s.methodCard, {
                    borderColor: isSelected ? colors.primary : colors.border,
                    backgroundColor: isSelected ? colors.primary + "08" : colors.card,
                  }]}
                  onPress={() => setSelectedMethod(key)}
                >
                  <View style={[s.methodIcon, { backgroundColor: isSelected ? colors.primary + "20" : colors.muted }]}>
                    <Text style={{ fontSize: 13, fontWeight: "800", color: isSelected ? colors.primary : colors.mutedForeground }}>{icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.methodLabel, { color: colors.foreground }]}>{label}</Text>
                    <Text style={[s.methodSub, { color: colors.mutedForeground }]}>{sub}</Text>
                  </View>
                  <View style={[s.radio, { borderColor: isSelected ? colors.primary : colors.border }]}>
                    {isSelected && <View style={[s.radioDot, { backgroundColor: colors.primary }]} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Price Summary */}
        <View style={s.priceBox}>
          <View style={s.priceRow}>
            <Text style={s.priceLbl}>Original Price</Text>
            <Text style={s.priceValStrike}>₹{originalPrice.toLocaleString()}</Text>
          </View>
          <View style={s.priceRow}>
            <Text style={s.priceLbl}>Discount ({discountPct}% off)</Text>
            <Text style={s.priceValGreen}>- ₹{discount.toLocaleString()}</Text>
          </View>
          <View style={s.priceRow}>
            <Text style={s.priceLbl}>Platform fee</Text>
            <Text style={s.priceValGreen}>Free</Text>
          </View>
          <View style={s.divider} />
          <View style={s.totalRow}>
            <Text style={s.totalLbl}>Total Amount</Text>
            <Text style={s.totalVal}>₹{payAmount.toLocaleString()}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Bar */}
      <View style={s.bottomBar}>
        {/* No-gateway warning */}
        {noGateway && (
          <View style={{
            backgroundColor: "#f59e0b18",
            borderWidth: 1,
            borderColor: "#f59e0b50",
            borderRadius: colors.radius,
            padding: 12,
            gap: 4,
          }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#f59e0b" }}>
              Payment gateway not configured
            </Text>
            <Text style={{ fontSize: 11, color: colors.mutedForeground, lineHeight: 16 }}>
              Go to Admin Panel → Payment Gateways and enter your Razorpay or Stripe API keys to enable real payments.
            </Text>
          </View>
        )}

        {/* Active gateway badge */}
        {gwObj && (
          <View style={s.gwBadge}>
            <Text style={{ fontSize: 10, fontWeight: "800", color: colors.primary }}>
              {gwObj.id === "razorpay" ? "R" : gwObj.id === "stripe" ? "S" : "P"}
            </Text>
            <Text style={s.gwBadgeText}>Secured by {gwObj.name}</Text>
          </View>
        )}

        {!noGateway && (
          <View style={s.guarantee}>
            <Text style={{ fontSize: 13, color: colors.success }}>✓</Text>
            <Text style={s.guaranteeText}>Secure payment  ·  30-day money back guarantee</Text>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            s.payBtn,
            { opacity: pressed || paying || gwLoading ? 0.85 : 1 },
          ]}
          onPress={handlePay}
          disabled={paying || gwLoading}
        >
          <LinearGradient
            colors={
              noGateway
                ? (["#6b7280", "#4b5563"] as [string, string])
                : ([colors.gradientStart, colors.gradientEnd] as [string, string])
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[StyleSheet.absoluteFill]}
          />
          {paying && !webViewUrl ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={s.payBtnText}>Preparing payment...</Text>
            </View>
          ) : gwLoading ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={s.payBtnText}>Loading gateway...</Text>
            </View>
          ) : (
            <Text style={s.payBtnText}>{payLabel}</Text>
          )}
        </Pressable>
      </View>

      {/* WebView Modal for Razorpay / Stripe checkout */}
      <Modal
        visible={!!webViewUrl}
        animationType="slide"
        onRequestClose={() => {
          setWebViewUrl(null);
          setPaying(false);
        }}
      >
        <View style={{ flex: 1, backgroundColor: "#0f0f13" }}>
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            paddingTop: insets.top + 10,
            paddingHorizontal: 16,
            paddingBottom: 12,
            backgroundColor: "#0f0f13",
            borderBottomWidth: 1,
            borderBottomColor: "#1e1e2e",
            gap: 12,
          }}>
            <Pressable
              style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "#1a1a24", alignItems: "center", justifyContent: "center" }}
              onPress={() => { setWebViewUrl(null); setPaying(false); }}
            >
              <Text style={{ fontSize: 18, color: "#fff" }}>✕</Text>
            </Pressable>
            <Text style={{ fontSize: 16, fontWeight: "700", color: "#fff" }}>
              {gwObj?.id === "razorpay" ? "Razorpay Checkout" : "Stripe Checkout"}
            </Text>
            <View style={{ flex: 1 }} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Text style={{ fontSize: 10, color: "#4ade80" }}>🔒</Text>
              <Text style={{ fontSize: 11, color: "#4ade80", fontWeight: "600" }}>Secure</Text>
            </View>
          </View>
          {webViewUrl && Platform.OS === "web" ? (
            // Web: use a browser iframe (react-native-webview is native-only)
            // @ts-ignore – iframe is valid HTML inside Expo Web (React Native Web)
            <iframe
              src={webViewUrl}
              style={{ flex: 1, border: "none", width: "100%", height: "100%" } as React.CSSProperties}
              allow="payment *"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation allow-modals"
            />
          ) : webViewUrl ? (
            <WebView
              ref={webViewRef}
              source={{ uri: webViewUrl }}
              onMessage={handleWebViewMessage}
              javaScriptEnabled
              domStorageEnabled
              style={{ flex: 1 }}
              onError={() => {
                setWebViewUrl(null);
                setPaying(false);
                Alert.alert("Error", "Could not load payment page. Please try again.");
              }}
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}
