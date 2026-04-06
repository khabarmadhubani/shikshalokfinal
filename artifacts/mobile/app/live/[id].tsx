import { router, useLocalSearchParams } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import * as ScreenOrientation from "expo-screen-orientation";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  useWindowDimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { API_BASE } from "@/lib/api";

const WEBSITE_DOMAIN = process.env.EXPO_PUBLIC_DOMAIN ?? "";

const SCREEN_W = Dimensions.get("window").width;
const VIDEO_H = Math.round(SCREEN_W * 9 / 16);

interface LiveSession {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  educatorName: string;
  subject: string;
  scheduledAt: string | null;
  status: "scheduled" | "live" | "ended";
  streamUrl: string;
  chatEnabled: boolean;
  viewerCount: number;
  endedAt: string | null;
  isPaid: boolean;
  price: number;
}

interface ActiveGateway { id: string; name: string; displayName: string; keyId: string; }
interface PaymentMsg {
  type: "success" | "failed" | "dismissed" | "error";
  razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string;
  paymentIntentId?: string; message?: string; description?: string;
}

interface ChatMessage {
  id: string;
  sessionId: string;
  userId: string;
  userName: string;
  message: string;
  isHost: boolean;
  createdAt: string;
}

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-IN", {
    weekday: "short", day: "numeric", month: "short",
    hour: "2-digit", minute: "2-digit",
  });
}

function InAppVideoPlayer({ uri, isLive }: { uri: string; isLive: boolean }) {
  const player = useVideoPlayer(uri, p => {
    p.loop = false;
    p.play();
  });

  return (
    <View style={{ width: SCREEN_W, height: VIDEO_H, backgroundColor: "#000" }}>
      <VideoView
        player={player}
        style={{ width: SCREEN_W, height: VIDEO_H }}
        allowsFullscreen
        allowsPictureInPicture
        contentFit="contain"
        nativeControls
      />
      {isLive && (
        <View style={{
          position: "absolute", top: 10, left: 10,
          flexDirection: "row", alignItems: "center", gap: 5,
          backgroundColor: "#ef4444", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
        }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "white" }} />
          <Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>LIVE</Text>
        </View>
      )}
    </View>
  );
}

function ThumbnailBanner({
  thumbnail, status, scheduledAt, viewerCount, isLive, isScheduled, isEnded,
}: {
  thumbnail: string; status: string; scheduledAt: string | null;
  viewerCount: number; isLive: boolean; isScheduled: boolean; isEnded: boolean;
}) {
  const colors = useColors();
  return (
    <View style={{ width: "100%", height: VIDEO_H, backgroundColor: isLive ? "#1a0a0a" : colors.card, position: "relative" }}>
      {thumbnail ? (
        <View style={{ flex: 1 }}>
          <View style={{ flex: 1, overflow: "hidden" }}>
            {/* eslint-disable-next-line @typescript-eslint/no-require-imports */}
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#111" }}>
              <Text style={{ fontSize: 24, color: "#fff", opacity: 0.3 }}>Loading…</Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 64 }}>📡</Text>
        </View>
      )}
      <View style={{ position: "absolute", bottom: 12, left: 12, right: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        {isScheduled && scheduledAt && (
          <View style={{ backgroundColor: "rgba(0,0,0,0.7)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16 }}>
            <Text style={{ color: "#93c5fd", fontSize: 12, fontWeight: "700" }}>Starts {fmtDate(scheduledAt)}</Text>
          </View>
        )}
        {isEnded && (
          <View style={{ backgroundColor: "rgba(0,0,0,0.7)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16 }}>
            <Text style={{ color: "#9ca3af", fontSize: 12, fontWeight: "700" }}>Session Ended</Text>
          </View>
        )}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16 }}>
          <Text style={{ color: "#fff", fontSize: 11 }}>👁</Text>
          <Text style={{ color: "#fff", fontSize: 11, fontWeight: "600" }}>{viewerCount}</Text>
        </View>
      </View>
    </View>
  );
}

export default function LiveDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const isLandscape = winW > winH;
  const { user, appSettings } = useApp();
  const primaryColor = appSettings.appPrimaryColor || colors.primary;

  const [session, setSession] = useState<LiveSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);
  const [showWebRoom, setShowWebRoom] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<"loading" | "free" | "paid" | "unpaid">("loading");
  const [activeGateway, setActiveGateway] = useState<ActiveGateway | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentWebViewUrl, setPaymentWebViewUrl] = useState<string | null>(null);
  const [paymentStep, setPaymentStep] = useState<"idle" | "paying" | "verifying" | "done" | "error">("idle");
  const [paymentError, setPaymentError] = useState("");
  const paymentWebViewRef = useRef<import("react-native-webview").WebView>(null);
  const scrollRef = useRef<ScrollView>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/live-sessions/${id}`);
      if (!res.ok) return;
      const data = await res.json() as LiveSession;
      setSession(data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [id]);

  const loadChat = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/live-sessions/${id}/chat`);
      const data = await res.json() as ChatMessage[];
      setMessages(data);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 100);
    } catch { /* ignore */ }
  }, [id]);

  useEffect(() => {
    loadSession();
    loadChat();
    pollRef.current = setInterval(() => {
      loadSession();
      loadChat();
    }, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [loadSession, loadChat]);

  useEffect(() => {
    if (!session) return;
    if (!session.isPaid) { setPaymentStatus("free"); return; }
    if (!user?.id) { setPaymentStatus("unpaid"); return; }
    fetch(`${API_BASE}/api/live-sessions/${id}/payment-status?userId=${user.id}`)
      .then(r => r.json())
      .then((d: { sessionIsPaid: boolean; hasPaid: boolean }) => {
        if (!d.sessionIsPaid) setPaymentStatus("free");
        else setPaymentStatus(d.hasPaid ? "paid" : "unpaid");
      })
      .catch(() => setPaymentStatus("free"));
  }, [session?.isPaid, id, user?.id]);

  useEffect(() => {
    fetch(`${API_BASE}/api/payments/active-gateway`)
      .then(r => r.json())
      .then((d: { gateway: ActiveGateway | null }) => { if (d.gateway) setActiveGateway(d.gateway); })
      .catch(() => {});
  }, []);

  async function startPayment() {
    if (!session || !activeGateway) return;
    setPaymentStep("paying");
    setPaymentError("");
    const prefill_name = user?.name ?? "";
    const prefill_email = "";
    const prefill_contact = user?.mobile ?? "";
    try {
      if (activeGateway.id === "razorpay") {
        const oRes = await fetch(`${API_BASE}/api/payments/razorpay/create-order`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: session.price, sessionId: id, sessionTitle: session.title }),
        });
        const oData = await oRes.json() as { orderId?: string; amount?: number; currency?: string; keyId?: string; error?: string };
        if (!oRes.ok || !oData.orderId) { setPaymentError(oData.error ?? "Could not create order."); setPaymentStep("error"); return; }
        const params = new URLSearchParams({
          orderId: oData.orderId, keyId: oData.keyId ?? activeGateway.keyId,
          amount: String(oData.amount ?? session.price * 100), currency: oData.currency ?? "INR",
          name: "ShikshaLok", description: `Live: ${session.title}`,
          prefill_name, prefill_email, prefill_contact,
        });
        setPaymentWebViewUrl(`${API_BASE}/api/payments/razorpay/checkout?${params.toString()}`);
      } else if (activeGateway.id === "stripe") {
        const iRes = await fetch(`${API_BASE}/api/payments/stripe/create-intent`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: session.price, currency: "inr", sessionId: id }),
        });
        const iData = await iRes.json() as { clientSecret?: string; publishableKey?: string; error?: string };
        if (!iRes.ok || !iData.clientSecret) { setPaymentError(iData.error ?? "Could not create intent."); setPaymentStep("error"); return; }
        const params = new URLSearchParams({
          clientSecret: iData.clientSecret, publishableKey: iData.publishableKey ?? activeGateway.keyId,
          amount: String(session.price * 100), currency: "INR", courseTitle: `Live: ${session.title}`,
        });
        setPaymentWebViewUrl(`${API_BASE}/api/payments/stripe/checkout?${params.toString()}`);
      } else {
        setPaymentError("Unsupported payment gateway."); setPaymentStep("error");
      }
      setShowPaymentModal(true);
    } catch { setPaymentError("Failed to start payment."); setPaymentStep("error"); }
  }

  async function handlePaymentMessage(event: { nativeEvent: { data: string } }) {
    let payload: PaymentMsg | null = null;
    try { payload = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (!payload?.type || !session) return;

    if (payload.type === "success") {
      setPaymentStep("verifying");
      try {
        let verified = false;
        let paymentRef = "";
        if (activeGateway?.id === "razorpay" && payload.razorpay_order_id) {
          const vRes = await fetch(`${API_BASE}/api/payments/razorpay/verify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ razorpay_order_id: payload.razorpay_order_id, razorpay_payment_id: payload.razorpay_payment_id, razorpay_signature: payload.razorpay_signature }),
          });
          const vData = await vRes.json() as { verified: boolean; paymentId?: string };
          verified = vData.verified; paymentRef = vData.paymentId ?? "";
        } else if (activeGateway?.id === "stripe" && payload.paymentIntentId) {
          verified = true; paymentRef = payload.paymentIntentId;
        }
        if (!verified) { setPaymentError("Payment verification failed."); setPaymentStep("error"); setShowPaymentModal(false); return; }
        await fetch(`${API_BASE}/api/live-sessions/${id}/record-payment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: Number(user?.id ?? 0), studentName: user?.name ?? "", studentEmail: "", paidAmount: session.price, paymentMethod: activeGateway?.id ?? "online", paymentRef }),
        });
        setPaymentStep("done");
        setShowPaymentModal(false);
        setPaymentWebViewUrl(null);
        setPaymentStatus("paid");
      } catch { setPaymentError("Payment recorded but something went wrong."); setPaymentStep("error"); setShowPaymentModal(false); }
    } else if (payload.type === "failed") {
      setPaymentError(payload.description ?? payload.message ?? "Payment failed."); setPaymentStep("error"); setShowPaymentModal(false);
    } else if (payload.type === "dismissed") {
      setPaymentStep("idle"); setShowPaymentModal(false); setPaymentWebViewUrl(null);
    } else if (payload.type === "error") {
      setPaymentError(payload.message ?? "Payment error."); setPaymentStep("error"); setShowPaymentModal(false);
    }
  }

  // When session ends while WebView is open, close it and go to mobile home
  useEffect(() => {
    if (showWebRoom && session?.status === "ended") {
      setShowWebRoom(false);
      router.replace("/(tabs)" as never);
    }
  }, [showWebRoom, session?.status]);

  const sendMessage = async () => {
    if (!msgText.trim() || !session) return;
    setSending(true);
    try {
      const res = await fetch(`${API_BASE}/api/live-sessions/${id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id ?? "",
          userName: user?.name ?? "Student",
          message: msgText.trim(),
          isHost: false,
        }),
      });
      const msg = await res.json() as ChatMessage;
      setMessages(prev => [...prev, msg]);
      setMsgText("");
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch { /* ignore */ }
    finally { setSending(false); }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#000", alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={primaryColor} size="large" />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", paddingTop: insets.top }}>
        <Text style={{ color: colors.foreground, fontSize: 16 }}>Session not found</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: primaryColor, borderRadius: 20 }}>
          <Text style={{ color: "#fff", fontWeight: "700" }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const isLive = session.status === "live";
  const isScheduled = session.status === "scheduled";
  const isEnded = session.status === "ended";
  const canPlayInApp = isLive && !!session.streamUrl;
  const liveRoomUrl = WEBSITE_DOMAIN ? `https://${WEBSITE_DOMAIN}/website/live/${id}?hideHeader=1` : null;

  if (showWebRoom && liveRoomUrl) {
    const injectedSessionJS = user
      ? `(function(){try{localStorage.setItem('edu_student_user',JSON.stringify(${JSON.stringify({
          id: user.id,
          name: user.name,
          lastName: user.lastName ?? "",
          email: user.email,
          mobile: user.mobile ?? "",
          role: user.role,
          xp: user.xp ?? 0,
          level: user.level ?? 1,
          streakDays: user.streakDays ?? 0,
          avatar: user.avatar,
        })}));}catch(e){}})();true;`
      : "true;";

    return (
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        <StatusBar barStyle="light-content" hidden={isLandscape} />
        {!isLandscape && <View style={{
          paddingTop: insets.top + 4,
          paddingBottom: 8,
          paddingHorizontal: 14,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          backgroundColor: "#000",
        }}>
          <Pressable
            onPress={async () => { await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP); setShowWebRoom(false); }}
            style={{ padding: 8, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.15)" }}
          >
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800" }}>←</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>{session.title}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#ef4444", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "white" }} />
            <Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>LIVE</Text>
          </View>
        </View>}
        <WebView
          source={{ uri: liveRoomUrl }}
          style={{ flex: 1 }}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          domStorageEnabled
          cameraEnabled
          microphoneEnabled
          injectedJavaScriptBeforeContentLoaded={injectedSessionJS}
          onError={e => console.warn("WebView error:", e.nativeEvent)}
          onMessage={async (event) => {
            try {
              const msg = JSON.parse(event.nativeEvent.data);
              if (msg.type === "orientation") {
                if (msg.lock === "landscape") {
                  await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
                } else {
                  await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
                }
              } else if (msg.type === "navigate" && msg.route === "home") {
                await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
                setShowWebRoom(false);
                router.replace("/(tabs)" as never);
              }
            } catch {}
          }}
          onShouldStartLoadWithRequest={(request) => {
            // Allow the initial live room URL to load
            if (request.url.includes(`/live/${id}`)) return true;
            // Block any navigation away (e.g. session-end redirect to home)
            // await orientation lock then navigate
            ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).then(() => {
              setShowWebRoom(false);
              router.replace("/(tabs)" as never);
            });
            return false;
          }}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#000" }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {/* Back header — overlay on video for live, normal otherwise */}
        <View style={{
          paddingTop: insets.top + 6,
          paddingBottom: 8,
          paddingHorizontal: 14,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          backgroundColor: canPlayInApp ? "#000" : colors.background,
          borderBottomWidth: canPlayInApp ? 0 : 1,
          borderBottomColor: colors.border,
          zIndex: 10,
        }}>
          <Pressable
            onPress={() => router.back()}
            style={{ padding: 8, borderRadius: 20, backgroundColor: canPlayInApp ? "rgba(255,255,255,0.15)" : colors.card }}
          >
            <Text style={{ color: canPlayInApp ? "#fff" : colors.foreground, fontSize: 18, fontWeight: "800" }}>←</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: canPlayInApp ? "#fff" : colors.foreground, fontWeight: "800", fontSize: 15 }}>{session.title}</Text>
            {session.educatorName ? <Text style={{ color: canPlayInApp ? "rgba(255,255,255,0.7)" : colors.mutedForeground, fontSize: 12 }}>{session.educatorName}</Text> : null}
          </View>
          {isLive && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#ef4444", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "white" }} />
              <Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>LIVE</Text>
            </View>
          )}
        </View>

        {/* Video player OR thumbnail banner */}
        {canPlayInApp ? (
          <InAppVideoPlayer uri={session.streamUrl} isLive={isLive} />
        ) : (
          <ThumbnailBanner
            thumbnail={session.thumbnail}
            status={session.status}
            scheduledAt={session.scheduledAt}
            viewerCount={session.viewerCount}
            isLive={isLive}
            isScheduled={isScheduled}
            isEnded={isEnded}
          />
        )}

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1, backgroundColor: colors.background }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          {/* Session info */}
          <View style={{ padding: 16 }}>
            {/* Viewer count row */}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
              {session.subject ? (
                <View style={{ backgroundColor: primaryColor + "20", borderWidth: 1, borderColor: primaryColor + "40", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 }}>
                  <Text style={{ color: primaryColor, fontSize: 11, fontWeight: "700" }}>{session.subject}</Text>
                </View>
              ) : null}
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginLeft: "auto" }}>
                <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>👁 {session.viewerCount} watching</Text>
              </View>
            </View>

            <Text style={{ color: colors.foreground, fontWeight: "900", fontSize: 18, lineHeight: 24, marginBottom: 6 }}>{session.title}</Text>
            {session.description ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 14, lineHeight: 21, marginBottom: 14 }}>{session.description}</Text>
            ) : null}

            {/* Scheduled info */}
            {isScheduled && session.scheduledAt && (
              <View style={{ backgroundColor: "#1e3a5f", borderWidth: 1, borderColor: "#3b82f6" + "50", padding: 12, borderRadius: 14, marginBottom: 14, flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Text style={{ fontSize: 22 }}>🗓</Text>
                <View>
                  <Text style={{ color: "#93c5fd", fontWeight: "800", fontSize: 13 }}>Upcoming Session</Text>
                  <Text style={{ color: "#60a5fa", fontSize: 12, marginTop: 2 }}>Starts {fmtDate(session.scheduledAt)}</Text>
                </View>
              </View>
            )}

            {/* Ended info */}
            {isEnded && (
              <View style={{ backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 14, borderRadius: 14, marginBottom: 14, alignItems: "center" }}>
                <Text style={{ fontSize: 28, marginBottom: 4 }}>🎬</Text>
                <Text style={{ color: colors.foreground, fontWeight: "700", fontSize: 15 }}>Session Ended</Text>
                {session.endedAt && <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4 }}>Ended {fmtDate(session.endedAt)}</Text>}
              </View>
            )}

            {/* Payment gate for paid sessions */}
            {isLive && liveRoomUrl && session.isPaid && paymentStatus === "unpaid" && (
              user ? (
                <View style={{ backgroundColor: "#1a1a2e", borderWidth: 1, borderColor: "#7c3aed50", borderRadius: 16, padding: 16, marginBottom: 14 }}>
                  <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15, marginBottom: 4 }}>🔒 Paid Live Session</Text>
                  <Text style={{ color: "#a78bfa", fontSize: 13, marginBottom: 14 }}>Pay ₹{session.price.toLocaleString("en-IN")} to join this live class</Text>
                  {paymentStep === "error" && (
                    <Text style={{ color: "#f87171", fontSize: 12, marginBottom: 10 }}>{paymentError}</Text>
                  )}
                  {paymentStep === "done" && (
                    <Text style={{ color: "#4ade80", fontSize: 12, marginBottom: 10 }}>✓ Payment successful! You can now join.</Text>
                  )}
                  <Pressable
                    onPress={startPayment}
                    disabled={paymentStep === "paying" || paymentStep === "verifying" || !activeGateway}
                    style={({ pressed }) => ({
                      backgroundColor: "#7c3aed",
                      borderRadius: 12, padding: 14,
                      flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
                      opacity: (paymentStep === "paying" || paymentStep === "verifying" || !activeGateway) ? 0.6 : pressed ? 0.85 : 1,
                    })}
                  >
                    <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>
                      {paymentStep === "paying" ? "Opening payment..." : paymentStep === "verifying" ? "Verifying..." : !activeGateway ? "Loading..." : `Pay ₹${session.price.toLocaleString("en-IN")} & Join`}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View style={{ marginBottom: 14, borderRadius: 14, borderWidth: 1, borderColor: "#7c3aed50", backgroundColor: "#1a1a2e", padding: 16, alignItems: "center", gap: 10 }}>
                  <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>🔒 Login Required</Text>
                  <Text style={{ color: "#a78bfa", fontSize: 13, textAlign: "center" }}>Log in to pay and join this live class (₹{session.price.toLocaleString("en-IN")})</Text>
                  <Pressable
                    onPress={() => router.push("/login" as never)}
                    style={({ pressed }) => ({
                      marginTop: 6,
                      backgroundColor: "#7c3aed",
                      borderRadius: 10,
                      paddingVertical: 12,
                      paddingHorizontal: 32,
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>Log In to Pay & Join</Text>
                  </Pressable>
                </View>
              )
            )}

            {/* Join Live Class button — requires login */}
            {isLive && liveRoomUrl && (paymentStatus === "free" || paymentStatus === "paid") && (
              user ? (
                <Pressable
                  onPress={() => setShowWebRoom(true)}
                  style={({ pressed }) => ({
                    backgroundColor: "#ef4444",
                    borderRadius: 14,
                    padding: 16,
                    marginBottom: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "white" }} />
                  <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>Join Live Class</Text>
                </Pressable>
              ) : (
                <View style={{ marginBottom: 14, borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: "#ef444440", backgroundColor: "#1a0a0a", padding: 16, alignItems: "center", gap: 10 }}>
                  <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>Login Required to Join</Text>
                  <Text style={{ color: "#a1a1aa", fontSize: 13, textAlign: "center" }}>You need to be logged in to watch this live class.</Text>
                  <Pressable
                    onPress={() => router.push("/login" as never)}
                    style={({ pressed }) => ({
                      marginTop: 6,
                      backgroundColor: "#ef4444",
                      borderRadius: 10,
                      paddingVertical: 12,
                      paddingHorizontal: 32,
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>Log In to Watch</Text>
                  </Pressable>
                </View>
              )
            )}

            {/* Live but no stream URL and no domain configured */}
            {isLive && !liveRoomUrl && (
              <View style={{ backgroundColor: "#1a0a0a", borderWidth: 1, borderColor: "#ef4444" + "40", padding: 14, borderRadius: 14, marginBottom: 14, alignItems: "center" }}>
                <Text style={{ fontSize: 28, marginBottom: 4 }}>📡</Text>
                <Text style={{ color: "#ef4444", fontWeight: "700", fontSize: 14 }}>Stream starting soon…</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4 }}>The educator is setting up the stream</Text>
              </View>
            )}

            {/* Chat section */}
            {session.chatEnabled && (
              <View>
                <Text style={{ color: colors.foreground, fontWeight: "800", fontSize: 16, marginBottom: 12 }}>
                  💬 Live Chat {messages.length > 0 ? `(${messages.length})` : ""}
                </Text>
                {messages.length === 0 ? (
                  <View style={{ backgroundColor: colors.card, borderRadius: 14, padding: 20, alignItems: "center", marginBottom: 8 }}>
                    <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>No messages yet — be the first to chat!</Text>
                  </View>
                ) : (
                  <View style={{ backgroundColor: colors.card, borderRadius: 14, padding: 12, marginBottom: 8, gap: 8 }}>
                    {messages.map(m => (
                      <View key={m.id} style={{ flexDirection: m.isHost ? "row-reverse" : "row", gap: 8 }}>
                        <View style={{
                          maxWidth: "78%",
                          backgroundColor: m.isHost ? primaryColor : colors.background,
                          borderRadius: 14,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderWidth: m.isHost ? 0 : 1,
                          borderColor: colors.border,
                        }}>
                          {!m.isHost && (
                            <Text style={{ color: primaryColor, fontSize: 11, fontWeight: "800", marginBottom: 2 }}>{m.userName}</Text>
                          )}
                          <Text style={{ color: m.isHost ? "#fff" : colors.foreground, fontSize: 13, lineHeight: 18 }}>{m.message}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Chat input */}
        {session.chatEnabled && (isLive || isScheduled) && (
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
            paddingBottom: insets.bottom + 10,
            backgroundColor: colors.card,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}>
            <TextInput
              style={{
                flex: 1,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 20,
                paddingHorizontal: 14,
                paddingVertical: 10,
                color: colors.foreground,
                fontSize: 14,
              }}
              placeholder="Send a message…"
              placeholderTextColor={colors.mutedForeground}
              value={msgText}
              onChangeText={setMsgText}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
            />
            <Pressable
              onPress={sendMessage}
              disabled={sending || !msgText.trim()}
              style={({ pressed }) => ({
                backgroundColor: primaryColor,
                width: 42,
                height: 42,
                borderRadius: 21,
                alignItems: "center",
                justifyContent: "center",
                opacity: (sending || !msgText.trim()) ? 0.5 : pressed ? 0.8 : 1,
              })}
            >
              <Text style={{ color: "#fff", fontSize: 18 }}>➤</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Payment WebView Modal */}
      <Modal visible={showPaymentModal} animationType="slide" onRequestClose={() => { setShowPaymentModal(false); setPaymentStep("idle"); setPaymentWebViewUrl(null); }}>
        <View style={{ flex: 1, backgroundColor: "#000", paddingTop: insets.top }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#222" }}>
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>🔒 Secure Payment</Text>
            <Pressable onPress={() => { setShowPaymentModal(false); setPaymentStep("idle"); setPaymentWebViewUrl(null); }} style={{ padding: 6 }}>
              <Text style={{ color: "#fff", fontSize: 18 }}>✕</Text>
            </Pressable>
          </View>
          {paymentWebViewUrl ? (
            <WebView
              ref={paymentWebViewRef}
              source={{ uri: paymentWebViewUrl }}
              style={{ flex: 1 }}
              javaScriptEnabled
              domStorageEnabled
              onMessage={handlePaymentMessage}
            />
          ) : (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
              <ActivityIndicator color="#7c3aed" size="large" />
              <Text style={{ color: "#aaa", marginTop: 12, fontSize: 14 }}>Setting up payment...</Text>
            </View>
          )}
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
