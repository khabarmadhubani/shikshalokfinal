import { Router, type IRouter, type Request, type Response } from "express";
import crypto from "node:crypto";
import { db, settingsTable } from "@workspace/db";

const router: IRouter = Router();

interface GatewayConfig {
  id: string;
  name: string;
  enabled: boolean;
  displayName: string;
  keyId: string;
  keySecret: string;
}

async function getSettings() {
  const rows = await db.select().from(settingsTable).limit(1);
  return rows[0] ?? null;
}

function parseGateways(raw: string | null | undefined): GatewayConfig[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getActiveGateway(gateways: GatewayConfig[]): GatewayConfig | null {
  return gateways.find((g) => g.enabled && g.keyId && g.keySecret) ?? null;
}

/* ─── GET /api/payments/active-gateway ─── */
router.get("/payments/active-gateway", async (_req: Request, res: Response): Promise<void> => {
  const settings = await getSettings();
  const gateways = parseGateways(settings?.paymentGateways);
  const active = getActiveGateway(gateways);
  if (!active) {
    res.json({ gateway: null });
    return;
  }
  res.json({
    gateway: {
      id: active.id,
      name: active.name,
      displayName: active.displayName,
      keyId: active.keyId,
    },
  });
});

/* ─── POST /api/payments/razorpay/create-order ─── */
router.post("/payments/razorpay/create-order", async (req: Request, res: Response): Promise<void> => {
  const { amount, currency = "INR", courseId, courseTitle, sessionId, sessionTitle } = req.body as {
    amount: number;
    currency?: string;
    courseId?: string;
    courseTitle?: string;
    sessionId?: string;
    sessionTitle?: string;
  };

  if (!amount || (!courseId && !sessionId)) {
    res.status(400).json({ error: "amount and courseId or sessionId are required" });
    return;
  }

  const settings = await getSettings();
  const gateways = parseGateways(settings?.paymentGateways);
  const gw = gateways.find((g) => g.id === "razorpay");

  if (!gw?.keyId || !gw?.keySecret) {
    res.status(503).json({ error: "Razorpay not configured" });
    return;
  }

  try {
    const Razorpay = (await import("razorpay")).default;
    const razorpay = new Razorpay({ key_id: gw.keyId, key_secret: gw.keySecret });

    const receiptId = sessionId ? `session_${sessionId}_${Date.now()}` : `course_${courseId}_${Date.now()}`;
    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency,
      receipt: receiptId,
      notes: sessionId
        ? { sessionId, sessionTitle: sessionTitle ?? "" }
        : { courseId: courseId ?? "", courseTitle: courseTitle ?? "" },
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: gw.keyId,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: msg });
  }
});

/* ─── POST /api/payments/razorpay/verify ─── */
router.post("/payments/razorpay/verify", async (req: Request, res: Response): Promise<void> => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body as {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  };

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    res.status(400).json({ error: "Missing signature fields" });
    return;
  }

  const settings = await getSettings();
  const gateways = parseGateways(settings?.paymentGateways);
  const gw = gateways.find((g) => g.id === "razorpay");

  if (!gw?.keySecret) {
    res.status(503).json({ error: "Razorpay not configured" });
    return;
  }

  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedSignature = crypto
    .createHmac("sha256", gw.keySecret)
    .update(body)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    res.status(400).json({ error: "Invalid payment signature", verified: false });
    return;
  }

  res.json({ verified: true, paymentId: razorpay_payment_id });
});

/* ─── GET /api/payments/razorpay/checkout ─── */
/* Serves an HTML page used inside a WebView for Razorpay checkout */
router.get("/payments/razorpay/checkout", (req: Request, res: Response): void => {
  const { orderId, keyId, amount, currency, name, description, prefill_email, prefill_contact, prefill_name } =
    req.query as Record<string, string>;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0f0f13;
      color: #fff;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-height: 100vh; padding: 20px;
      text-align: center;
    }
    .logo { font-size: 36px; margin-bottom: 16px; }
    h1 { font-size: 20px; font-weight: 700; margin-bottom: 8px; }
    p { font-size: 14px; color: #a0a0b0; margin-bottom: 24px; }
    .spinner {
      width: 40px; height: 40px;
      border: 3px solid rgba(255,255,255,0.1);
      border-top-color: #7c5df9;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto 16px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .err { color: #f87171; font-size: 13px; margin-top: 16px; display: none; }
  </style>
</head>
<body>
  <div class="logo">💳</div>
  <h1>Redirecting to Razorpay...</h1>
  <p>Please wait while we open the secure payment page.</p>
  <div class="spinner"></div>
  <div class="err" id="err"></div>

  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script>
    function send(msg) {
      var str = JSON.stringify(msg);
      if (window.ReactNativeWebView) {
        // React Native WebView (iOS / Android)
        window.ReactNativeWebView.postMessage(str);
      } else if (window.parent && window.parent !== window) {
        // Web iframe fallback (Expo Web / browser)
        window.parent.postMessage(str, '*');
      } else {
        console.log('RazorpayMsg:', str);
      }
    }

    var options = {
      key: ${JSON.stringify(keyId || "")},
      amount: ${JSON.stringify(amount || "0")},
      currency: ${JSON.stringify(currency || "INR")},
      name: ${JSON.stringify(name || "ShikshaLok")},
      description: ${JSON.stringify(description || "Course Purchase")},
      order_id: ${JSON.stringify(orderId || "")},
      prefill: {
        name: ${JSON.stringify(prefill_name || "")},
        email: ${JSON.stringify(prefill_email || "")},
        contact: ${JSON.stringify(prefill_contact || "")},
      },
      theme: { color: "#7c5df9" },
      modal: { ondismiss: function() { send({ type: "dismissed" }); } },
      handler: function(response) {
        send({
          type: "success",
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        });
      },
    };

    try {
      var rzp = new Razorpay(options);
      rzp.on("payment.failed", function(resp) {
        send({ type: "failed", code: resp.error.code, description: resp.error.description });
      });
      window.addEventListener("load", function() { rzp.open(); });
    } catch(e) {
      document.getElementById("err").style.display = "block";
      document.getElementById("err").textContent = "Error: " + e.message;
      send({ type: "error", message: e.message });
    }
  </script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html");
  res.send(html);
});

/* ─── POST /api/payments/stripe/create-intent ─── */
router.post("/payments/stripe/create-intent", async (req: Request, res: Response): Promise<void> => {
  const { amount, currency = "inr", courseId, sessionId } = req.body as {
    amount: number;
    currency?: string;
    courseId?: string;
    sessionId?: string;
  };

  if (!amount || (!courseId && !sessionId)) {
    res.status(400).json({ error: "amount and courseId or sessionId are required" });
    return;
  }

  const settings = await getSettings();
  const gateways = parseGateways(settings?.paymentGateways);
  const gw = gateways.find((g) => g.id === "stripe");

  if (!gw?.keyId || !gw?.keySecret) {
    res.status(503).json({ error: "Stripe not configured" });
    return;
  }

  try {
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(gw.keySecret);

    const intent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency,
      metadata: { courseId: courseId ?? "" },
    });

    res.json({
      clientSecret: intent.client_secret,
      publishableKey: gw.keyId,
      intentId: intent.id,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: msg });
  }
});

/* ─── GET /api/payments/stripe/checkout ─── */
router.get("/payments/stripe/checkout", (req: Request, res: Response): void => {
  const { clientSecret, publishableKey, amount, currency = "INR", courseTitle } =
    req.query as Record<string, string>;

  const displayAmount = amount ? (parseInt(amount) / 100).toFixed(2) : "0.00";
  const currencySymbol = currency.toUpperCase() === "INR" ? "₹" : "$";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Stripe Payment</title>
  <script src="https://js.stripe.com/v3/"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0f0f13; color: #fff; padding: 24px; min-height: 100vh;
    }
    h2 { font-size: 18px; font-weight: 700; margin-bottom: 4px; }
    .sub { font-size: 13px; color: #a0a0b0; margin-bottom: 24px; }
    .amount { font-size: 28px; font-weight: 800; color: #7c5df9; margin-bottom: 24px; }
    #payment-element { background: #1a1a24; border-radius: 12px; padding: 16px; margin-bottom: 20px; }
    button {
      width: 100%; padding: 16px; background: linear-gradient(135deg, #7c5df9, #a78bfa);
      color: #fff; border: none; border-radius: 12px; font-size: 16px; font-weight: 700;
      cursor: pointer; transition: opacity 0.2s;
    }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .err { color: #f87171; font-size: 13px; margin-top: 12px; }
    .spinner {
      display: inline-block; width: 16px; height: 16px;
      border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff;
      border-radius: 50%; animation: spin 0.7s linear infinite;
      vertical-align: middle; margin-right: 8px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <h2>${courseTitle ? courseTitle.substring(0, 40) : "Course Purchase"}</h2>
  <p class="sub">Secure payment via Stripe</p>
  <div class="amount">${currencySymbol}${displayAmount}</div>
  <div id="payment-element"></div>
  <button id="pay-btn">Pay ${currencySymbol}${displayAmount}</button>
  <div class="err" id="err"></div>

  <script>
    function send(msg) {
      var str = JSON.stringify(msg);
      if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(str);
      else if (window.parent && window.parent !== window) window.parent.postMessage(str, '*');
      else console.log(str);
    }

    var stripe = Stripe(${JSON.stringify(publishableKey || "")});
    var elements = stripe.elements({ clientSecret: ${JSON.stringify(clientSecret || "")}, appearance: { theme: "night" } });
    var paymentElement = elements.create("payment");
    paymentElement.mount("#payment-element");

    document.getElementById("pay-btn").addEventListener("click", async function() {
      var btn = document.getElementById("pay-btn");
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span>Processing...';
      var result = await stripe.confirmPayment({
        elements,
        redirect: "if_required",
      });
      if (result.error) {
        document.getElementById("err").textContent = result.error.message;
        btn.disabled = false;
        btn.textContent = "Try Again";
        send({ type: "failed", message: result.error.message });
      } else {
        send({ type: "success", paymentIntentId: result.paymentIntent.id, status: result.paymentIntent.status });
      }
    });
  </script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html");
  res.send(html);
});

export default router;
