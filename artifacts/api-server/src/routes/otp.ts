import { Router, type IRouter } from "express";
import { eq, and, gt } from "drizzle-orm";
import { db, otpsTable, usersTable, settingsTable } from "@workspace/db";
import nodemailer from "nodemailer";

const router: IRouter = Router();

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function getSmtpSettings() {
  const [s] = await db.select({
    smtpEnabled: settingsTable.smtpEnabled,
    smtpHost: settingsTable.smtpHost,
    smtpPort: settingsTable.smtpPort,
    smtpSecure: settingsTable.smtpSecure,
    smtpUser: settingsTable.smtpUser,
    smtpPass: settingsTable.smtpPass,
    smtpFrom: settingsTable.smtpFrom,
    smsEnabled: settingsTable.smsEnabled,
    smsProvider: settingsTable.smsProvider,
    smsApiKey: settingsTable.smsApiKey,
    smsSenderId: settingsTable.smsSenderId,
    smsTemplateId: settingsTable.smsTemplateId,
    smsSid: settingsTable.smsSid,
  }).from(settingsTable).limit(1);
  return s;
}

async function sendEmailOtp(to: string, otp: string): Promise<{ sent: boolean; error?: string }> {
  const cfg = await getSmtpSettings();
  if (!cfg?.smtpEnabled || !cfg.smtpHost || !cfg.smtpUser || !cfg.smtpPass) {
    return { sent: false, error: "SMTP not configured" };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort ?? 587,
      secure: cfg.smtpSecure ?? false,
      auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
      tls: { rejectUnauthorized: false },
    });
    const from = cfg.smtpFrom || cfg.smtpUser;
    await transporter.sendMail({
      from: `"ShikshaLok" <${from}>`,
      to,
      subject: "Your ShikshaLok Verification Code",
      text: `Your OTP is: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#08080f;color:#fff;border-radius:12px;">
          <h2 style="color:#7B61FF;margin-bottom:8px;">ShikshaLok</h2>
          <p style="color:#aaa;margin-bottom:24px;">Email Verification</p>
          <div style="background:#1a1a2e;border-radius:10px;padding:24px;text-align:center;margin-bottom:24px;">
            <p style="color:#aaa;font-size:13px;margin-bottom:12px;">Your verification code</p>
            <h1 style="letter-spacing:12px;font-size:36px;color:#7B61FF;margin:0;">${otp}</h1>
          </div>
          <p style="color:#666;font-size:12px;">This code expires in 10 minutes. Never share it with anyone.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[SMTP] Email send failed:", msg);
    return { sent: false, error: msg };
  }
}

async function sendSmsOtp(mobile: string, otp: string): Promise<{ sent: boolean; error?: string }> {
  const cfg = await getSmtpSettings();
  if (!cfg?.smsEnabled || !cfg.smsApiKey) {
    return { sent: false, error: "SMS not configured" };
  }

  try {
    // ── MSG91 ────────────────────────────────────────────────────────────────
    if (cfg.smsProvider === "msg91") {
      const templateId = cfg.smsTemplateId || "";
      const senderId = cfg.smsSenderId || "EDUAPP";
      const url = `https://api.msg91.com/api/v5/otp?template_id=${encodeURIComponent(templateId)}&mobile=91${mobile}&authkey=${encodeURIComponent(cfg.smsApiKey)}&otp=${otp}&sender=${encodeURIComponent(senderId)}`;
      const response = await fetch(url, { method: "GET" });
      const data = await response.json() as Record<string, unknown>;
      if (data.type === "success") return { sent: true };
      return { sent: false, error: String(data.message ?? "MSG91 failed") };
    }

    // ── Fast2SMS ─────────────────────────────────────────────────────────────
    if (cfg.smsProvider === "fast2sms") {
      const route = cfg.smsSid || "otp"; // "otp" or "dlt"
      let body: Record<string, string>;
      if (route === "dlt") {
        body = {
          route: "dlt",
          sender_id: cfg.smsSenderId || "EDUAPP",
          message: cfg.smsTemplateId || `Your ShikshaLok OTP is ${otp}. Valid for 10 minutes.`,
          variables_values: otp,
          flash: "0",
          numbers: mobile,
        };
      } else {
        body = {
          route: "otp",
          variables_values: otp,
          flash: "0",
          numbers: mobile,
        };
      }
      const response = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: cfg.smsApiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const data = await response.json() as Record<string, unknown>;
      if (data.return === true) return { sent: true };
      return { sent: false, error: String(data.message ?? "Fast2SMS failed") };
    }

    // ── 2Factor ───────────────────────────────────────────────────────────────
    if (cfg.smsProvider === "2factor") {
      const templateName = cfg.smsTemplateId?.trim() || "AUTOGEN";
      const url = `https://2factor.in/API/V1/${encodeURIComponent(cfg.smsApiKey)}/SMS/${mobile}/${otp}/${encodeURIComponent(templateName)}`;
      const response = await fetch(url, { method: "GET" });
      const data = await response.json() as Record<string, unknown>;
      if (data.Status === "Success") return { sent: true };
      return { sent: false, error: String(data.Details ?? "2Factor failed") };
    }

    // ── Kaleyra ───────────────────────────────────────────────────────────────
    if (cfg.smsProvider === "kaleyra") {
      const sid = cfg.smsSid;
      if (!sid) return { sent: false, error: "Kaleyra Account SID is required" };
      const response = await fetch(`https://api.kaleyra.io/v1/${encodeURIComponent(sid)}/messages`, {
        method: "POST",
        headers: {
          "api-key": cfg.smsApiKey,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          to: `+91${mobile}`,
          type: "OTP",
          sender: cfg.smsSenderId || "EDUAPP",
          body: `Your ShikshaLok OTP is ${otp}. Valid for 10 minutes. Do not share it with anyone.`,
          template_id: cfg.smsTemplateId || "",
        }).toString(),
      });
      const data = await response.json() as Record<string, unknown>;
      if (response.ok && data.data) return { sent: true };
      return { sent: false, error: String(data.message ?? "Kaleyra failed") };
    }

    // ── Textlocal ─────────────────────────────────────────────────────────────
    if (cfg.smsProvider === "textlocal") {
      const sender = cfg.smsSenderId || "EDUAPP";
      const message = `Your ShikshaLok OTP is ${otp}. Valid for 10 minutes. Do not share.`;
      const response = await fetch("https://api.textlocal.in/send/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          apikey: cfg.smsApiKey,
          sender,
          numbers: `91${mobile}`,
          message,
        }).toString(),
      });
      const data = await response.json() as Record<string, unknown>;
      if (data.status === "success") return { sent: true };
      const errs = data.errors as Array<{ message: string }> | undefined;
      return { sent: false, error: errs?.[0]?.message ?? "Textlocal failed" };
    }

    // ── Twilio ────────────────────────────────────────────────────────────────
    if (cfg.smsProvider === "twilio") {
      const sid = cfg.smsSid;
      const token = cfg.smsApiKey;
      const from = cfg.smsSenderId || "+1234567890";
      const body = `Your ShikshaLok OTP is: ${otp}. Valid for 10 minutes.`;
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ To: `+91${mobile}`, From: from, Body: body }).toString(),
      });
      const data = await response.json() as Record<string, unknown>;
      if (data.sid) return { sent: true };
      return { sent: false, error: String(data.message ?? "Twilio failed") };
    }

    return { sent: false, error: `Unknown SMS provider: ${cfg.smsProvider}` };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[SMS] Send failed:", msg);
    return { sent: false, error: msg };
  }
}

router.post("/auth/send-otp", async (req, res): Promise<void> => {
  const { identifier, type } = req.body as { identifier: string; type: "email" | "mobile" };

  if (!identifier || !type) {
    res.status(400).json({ error: "identifier and type are required." });
    return;
  }

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await db.delete(otpsTable).where(
    and(eq(otpsTable.identifier, identifier), eq(otpsTable.type, type))
  );

  await db.insert(otpsTable).values({ identifier, type, otp, expiresAt });

  const isDev = process.env.NODE_ENV !== "production";
  let deliveryStatus: "sent" | "dev" | "failed" = "dev";
  let deliveryError: string | undefined;

  if (type === "email") {
    const result = await sendEmailOtp(identifier, otp);
    if (result.sent) {
      deliveryStatus = "sent";
    } else {
      deliveryError = result.error;
      console.log(`[OTP] EMAIL OTP for ${identifier}: ${otp} (dev mode — SMTP not configured: ${result.error})`);
    }
  } else {
    const result = await sendSmsOtp(identifier, otp);
    if (result.sent) {
      deliveryStatus = "sent";
    } else {
      deliveryError = result.error;
      console.log(`[OTP] SMS OTP for ${identifier}: ${otp} (dev mode — SMS not configured: ${result.error})`);
    }
  }

  res.json({
    ok: true,
    message: deliveryStatus === "sent"
      ? `OTP sent to your ${type === "email" ? "email address" : "mobile number"}`
      : `OTP generated (${type === "email" ? "SMTP" : "SMS"} not configured — see OTP below in dev mode)`,
    devOtp: isDev ? otp : undefined,
    delivered: deliveryStatus === "sent",
    providerError: isDev ? deliveryError : undefined,
  });
});

router.post("/auth/verify-otp", async (req, res): Promise<void> => {
  const { identifier, type, otp } = req.body as { identifier: string; type: "email" | "mobile"; otp: string };

  if (!identifier || !type || !otp) {
    res.status(400).json({ error: "identifier, type, and otp are required." });
    return;
  }

  const [record] = await db.select().from(otpsTable).where(
    and(
      eq(otpsTable.identifier, identifier),
      eq(otpsTable.type, type),
      eq(otpsTable.used, false),
      gt(otpsTable.expiresAt, new Date())
    )
  );

  if (!record) {
    res.status(400).json({ error: "Invalid or expired OTP. Please request a new one." });
    return;
  }

  if (record.otp !== otp.trim()) {
    res.status(400).json({ error: "Incorrect OTP. Please try again." });
    return;
  }

  await db.update(otpsTable).set({ used: true }).where(eq(otpsTable.id, record.id));

  if (type === "email") {
    await db.update(usersTable).set({ emailVerified: true }).where(eq(usersTable.email, identifier));
  } else {
    await db.update(usersTable).set({ mobileVerified: true }).where(eq(usersTable.mobile, identifier));
  }

  res.json({ ok: true, message: `${type === "email" ? "Email" : "Mobile"} verified successfully.` });
});

router.get("/auth/otp-settings", async (_req, res): Promise<void> => {
  const [settings] = await db.select({
    requireEmailOtp: settingsTable.requireEmailOtp,
    requireMobileOtp: settingsTable.requireMobileOtp,
  }).from(settingsTable).limit(1);

  res.json(settings ?? { requireEmailOtp: false, requireMobileOtp: false });
});

router.post("/auth/test-smtp", async (req, res): Promise<void> => {
  const { to } = req.body as { to: string };
  if (!to) {
    res.status(400).json({ error: "to email is required." });
    return;
  }
  const result = await sendEmailOtp(to, "123456");
  if (result.sent) {
    res.json({ ok: true, message: "Test email sent successfully." });
  } else {
    res.status(400).json({ ok: false, error: result.error ?? "Failed to send test email." });
  }
});

export default router;
