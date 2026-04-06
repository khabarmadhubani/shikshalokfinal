import { useEffect, useRef, useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { useGetCourse } from "@workspace/api-client-react";
import { getStudentUser } from "@/lib/session";
import { useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck, Lock, Loader2, CheckCircle, ArrowLeft,
  AlertTriangle, CreditCard,
} from "lucide-react";

interface GatewayInfo {
  id: string;
  name: string;
  displayName: string;
  keyId: string;
}

type Step = "loading" | "no-gateway" | "ready" | "paying" | "verifying" | "done" | "error";

export default function CheckoutPage() {
  const params = useParams();
  const id = params.id || "";
  const [, setLocation] = useLocation();
  const studentUser = getStudentUser();
  const queryClient = useQueryClient();

  const { data: course, isLoading: courseLoading } = useGetCourse(id, {
    query: { enabled: !!id, queryKey: ["/api/courses", id] },
  });

  const [step, setStep] = useState<Step>("loading");
  const [gateway, setGateway] = useState<GatewayInfo | null>(null);
  const [iframeUrl, setIframeUrl] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  /* ─── Redirect if not logged in ─── */
  useEffect(() => {
    if (!studentUser) setLocation("/auth");
  }, [studentUser]);

  /* ─── Fetch active payment gateway ─── */
  useEffect(() => {
    if (!course) return;
    (async () => {
      try {
        const res = await fetch("/api/payments/active-gateway");
        const data = await res.json() as { gateway: GatewayInfo | null };
        if (!data.gateway) {
          setStep("no-gateway");
          return;
        }
        setGateway(data.gateway);
        setStep("ready");
      } catch {
        setStep("no-gateway");
      }
    })();
  }, [course]);

  /* ─── Listen for postMessage from payment iframe ─── */
  useEffect(() => {
    async function handleMessage(event: MessageEvent) {
      let payload: { type: string; razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string; paymentIntentId?: string; message?: string; description?: string } | null = null;
      try {
        payload = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (!payload || !payload.type) return;

      if (payload.type === "success") {
        setStep("verifying");
        try {
          let verified = false;
          let paymentRef = "";

          if (gateway?.id === "razorpay" && payload.razorpay_order_id) {
            const vRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: payload.razorpay_order_id,
                razorpay_payment_id: payload.razorpay_payment_id,
                razorpay_signature: payload.razorpay_signature,
              }),
            });
            const vData = await vRes.json() as { verified: boolean; paymentId?: string };
            verified = vData.verified;
            paymentRef = vData.paymentId ?? "";
          } else if (gateway?.id === "stripe" && payload.paymentIntentId) {
            verified = true;
            paymentRef = payload.paymentIntentId;
          }

          if (!verified) {
            setErrorMsg("Payment verification failed. Your card was not charged.");
            setStep("error");
            return;
          }

          const payAmount = (course as any)?.discountedPrice ?? course?.price ?? 0;
          const eRes = await fetch("/api/enrollments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: Number(studentUser!.id),
              studentName: `${studentUser!.name} ${studentUser!.lastName ?? ""}`.trim(),
              studentEmail: studentUser!.email,
              courseId: Number(id),
              courseTitle: course?.title ?? "",
              paidAmount: payAmount,
              paymentMethod: gateway?.id ?? "online",
              paymentRef,
            }),
          });
          const eData = await eRes.json() as { error?: string };
          if (!eRes.ok) {
            setErrorMsg(eData.error ?? "Enrollment failed after payment. Contact support.");
            setStep("error");
            return;
          }

          await queryClient.invalidateQueries({ queryKey: ["/api/enrollments", studentUser!.id] });
          setStep("done");
          setTimeout(() => setLocation(`/courses/${id}/learn`), 2000);
        } catch {
          setErrorMsg("Something went wrong after payment. Contact support with your payment ID.");
          setStep("error");
        }
      } else if (payload.type === "failed") {
        setErrorMsg(payload.description ?? payload.message ?? "Payment failed. Please try again.");
        setStep("error");
      } else if (payload.type === "dismissed") {
        setStep("ready");
        setIframeUrl("");
      } else if (payload.type === "error") {
        setErrorMsg(payload.message ?? "Payment error occurred.");
        setStep("error");
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [gateway, course, studentUser, id]);

  /* ─── Launch payment iframe ─── */
  async function handlePay() {
    if (!gateway || !course || !studentUser) return;
    setStep("paying");
    setErrorMsg("");

    try {
      const apiBase = "";
      const prefill_name = `${studentUser.name} ${studentUser.lastName ?? ""}`.trim();
      const prefill_email = studentUser.email ?? "";

      const payAmount = (course as any).discountedPrice ?? course.price;

      if (gateway.id === "razorpay") {
        const oRes = await fetch("/api/payments/razorpay/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: payAmount,
            courseId: String(id),
            courseTitle: course.title ?? "Course",
          }),
        });
        const oData = await oRes.json() as { orderId?: string; amount?: number; currency?: string; keyId?: string; error?: string };
        if (!oRes.ok || !oData.orderId) {
          setErrorMsg(oData.error ?? "Could not create payment order. Try again.");
          setStep("error");
          return;
        }
        const params = new URLSearchParams({
          orderId: oData.orderId,
          keyId: oData.keyId ?? gateway.keyId,
          amount: String(oData.amount ?? payAmount * 100),
          currency: oData.currency ?? "INR",
          name: "ShikshaLok",
          description: course.title ?? "Course Purchase",
          prefill_name,
          prefill_email,
          prefill_contact: studentUser.mobile ?? "",
        });
        setIframeUrl(`${apiBase}/api/payments/razorpay/checkout?${params.toString()}`);

      } else if (gateway.id === "stripe") {
        const iRes = await fetch("/api/payments/stripe/create-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: payAmount,
            currency: "inr",
            courseId: String(id),
          }),
        });
        const iData = await iRes.json() as { clientSecret?: string; publishableKey?: string; error?: string };
        if (!iRes.ok || !iData.clientSecret) {
          setErrorMsg(iData.error ?? "Could not create payment intent. Try again.");
          setStep("error");
          return;
        }
        const params = new URLSearchParams({
          clientSecret: iData.clientSecret,
          publishableKey: iData.publishableKey ?? gateway.keyId,
          amount: String(payAmount * 100),
          currency: "INR",
          courseTitle: course.title ?? "Course Purchase",
        });
        setIframeUrl(`${apiBase}/api/payments/stripe/checkout?${params.toString()}`);

      } else {
        setErrorMsg("Unsupported payment gateway. Contact admin.");
        setStep("error");
        return;
      }
    } catch {
      setErrorMsg("Failed to start payment. Check your connection and try again.");
      setStep("error");
    }
  }

  /* ─── Loading skeleton ─── */
  if (courseLoading || (step === "loading" && !gateway)) {
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!course) {
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center text-center px-4">
          <div>
            <p className="text-xl font-bold mb-2">Course not found</p>
            <Link href="/courses"><Button variant="outline">Browse Courses</Button></Link>
          </div>
        </div>
      </Layout>
    );
  }

  /* ─── Done ─── */
  if (step === "done") {
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4">
          <div className="text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="text-2xl font-black mb-2">Payment Successful!</h1>
            <p className="text-muted-foreground mb-1">
              You're enrolled in <span className="font-semibold text-foreground">{course.title}</span>
            </p>
            <p className="text-sm text-muted-foreground">Redirecting you to your course...</p>
            <Loader2 className="w-5 h-5 animate-spin mx-auto mt-4 text-primary" />
          </div>
        </div>
      </Layout>
    );
  }

  /* ─── Verifying ─── */
  if (step === "verifying") {
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4">
          <div className="text-center">
            <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-5" />
            <h1 className="text-xl font-bold mb-1">Verifying Payment...</h1>
            <p className="text-muted-foreground text-sm">Confirming your transaction, please wait.</p>
          </div>
        </div>
      </Layout>
    );
  }

  /* ─── No gateway configured ─── */
  if (step === "no-gateway") {
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-amber-600" />
            </div>
            <h1 className="text-xl font-black mb-2">Payments Not Available</h1>
            <p className="text-muted-foreground text-sm mb-5">
              The platform has not configured a payment gateway yet. Please contact support or check back later.
            </p>
            <Link href={`/courses/${id}`}>
              <Button variant="outline">Back to Course</Button>
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  /* ─── Error ─── */
  if (step === "error") {
    return (
      <Layout>
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <h1 className="text-xl font-black mb-2">Payment Failed</h1>
            <p className="text-muted-foreground text-sm mb-5">{errorMsg}</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => { setStep("ready"); setIframeUrl(""); }}>Try Again</Button>
              <Link href={`/courses/${id}`}>
                <Button variant="outline">Back to Course</Button>
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  /* ─── Payment iframe overlay ─── */
  const showIframe = step === "paying" && iframeUrl;

  return (
    <Layout>
      {/* Payment iframe overlay */}
      {showIframe && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card rounded-2xl overflow-hidden shadow-2xl relative" style={{ height: "min(90vh, 640px)" }}>
            <div className="flex items-center justify-between px-4 py-3 border-b bg-card">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Lock className="w-4 h-4 text-green-600" />
                Secure Payment via {gateway?.displayName ?? gateway?.name}
              </div>
              <button
                className="text-muted-foreground hover:text-foreground text-lg leading-none"
                onClick={() => { setStep("ready"); setIframeUrl(""); }}
              >
                ✕
              </button>
            </div>
            <iframe
              ref={iframeRef}
              src={iframeUrl}
              className="w-full h-full border-0"
              allow="payment"
              title="Payment"
            />
          </div>
        </div>
      )}

      {/* Main checkout layout */}
      <div className="min-h-[calc(100vh-64px)] flex items-start justify-center px-4 sm:px-6 py-10 bg-muted/30">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 gap-8">

          {/* Left — payment trigger */}
          <div className="lg:col-span-3 bg-card border rounded-2xl p-6 sm:p-8 shadow-sm">
            <Link href={`/courses/${id}`}>
              <button className="flex items-center gap-1 text-sm text-primary hover:underline mb-6">
                <ArrowLeft className="w-4 h-4" /> Back to course
              </button>
            </Link>

            <h1 className="text-2xl font-black mb-1">Secure Checkout</h1>
            <p className="text-muted-foreground text-sm mb-6 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> 256-bit SSL encrypted payment
            </p>

            {/* Gateway badge */}
            {gateway && (
              <div className="flex items-center gap-3 p-4 rounded-xl border bg-muted/40 mb-6">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{gateway.displayName}</p>
                  <p className="text-xs text-muted-foreground">
                    {gateway.id === "razorpay"
                      ? "UPI · Cards · Net Banking · Wallets"
                      : "Credit / Debit Card · Wallets"}
                  </p>
                </div>
                <div className="ml-auto">
                  <Lock className="w-4 h-4 text-green-600" />
                </div>
              </div>
            )}

            <div className="space-y-3 text-sm text-muted-foreground mb-8">
              <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-green-600 shrink-0" /> Your payment is processed securely by {gateway?.name ?? "our payment partner"}</div>
              <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-green-600 shrink-0" /> Card details are never stored on our servers</div>
              <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-primary shrink-0" /> Enrollment is activated instantly after payment</div>
            </div>

            <Button
              size="lg"
              className="w-full h-14 text-lg shadow-md shadow-primary/20 font-bold"
              onClick={handlePay}
              disabled={step === "paying"}
            >
              {step === "paying" && !iframeUrl ? (
                <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Opening payment...</>
              ) : (
                <><ShieldCheck className="mr-2 h-5 w-5" /> Pay ₹{((course as any).discountedPrice ?? course.price)?.toLocaleString("en-IN") ?? "4999"}</>
              )}
            </Button>

            <p className="text-center text-xs text-muted-foreground mt-4">
              By completing your purchase you agree to our Terms of Service.
            </p>
          </div>

          {/* Right — order summary */}
          <div className="lg:col-span-2">
            <div className="bg-card border rounded-2xl p-6 shadow-sm sticky top-24">
              <h2 className="font-bold text-base mb-4 text-muted-foreground uppercase tracking-wide text-xs">Order Summary</h2>

              {course.thumbnailUrl && (
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  className="w-full rounded-xl mb-4 object-cover aspect-video"
                />
              )}

              <p className="font-bold text-base leading-snug mb-1">{course.title}</p>
              {course.instructor && (
                <p className="text-sm text-muted-foreground mb-4">by {course.instructor}</p>
              )}

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Original price</span>
                  {(course as any).discountedPrice ? (
                    <span className="line-through text-muted-foreground">₹{course.price?.toLocaleString("en-IN") ?? "4999"}</span>
                  ) : (
                    <span>₹{course.price?.toLocaleString("en-IN") ?? "4999"}</span>
                  )}
                </div>
                {(course as any).discountedPrice && (
                  <div className="flex justify-between text-sm text-green-600 font-medium">
                    <span>Discount</span>
                    <span>-₹{(course.price - (course as any).discountedPrice).toLocaleString("en-IN")}</span>
                  </div>
                )}
              </div>

              <div className="border-t mt-4 pt-4 flex justify-between font-black text-lg">
                <span>Total</span>
                <span className="text-primary">₹{((course as any).discountedPrice ?? course.price)?.toLocaleString("en-IN") ?? "4999"}</span>
              </div>

              <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-green-600 shrink-0" /> 30-day money-back guarantee</div>
                <div className="flex items-center gap-2"><Lock className="w-4 h-4 shrink-0" /> Secure payment</div>
                <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600 shrink-0" /> Lifetime access after purchase</div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
}
