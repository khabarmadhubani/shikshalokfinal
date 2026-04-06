# ShikshaLok — Complete Deployment Guide
## Deploy Everything on Your Own Domain (Replit Hosting)

---

## What Gets Deployed

| App | URL After Deploy |
|-----|-----------------|
| Public Website | `https://yourdomain.com/website/` |
| Admin Panel | `https://yourdomain.com/admin/` |
| Educator Panel | `https://yourdomain.com/educator-panel/` |
| Mobile Web App | `https://yourdomain.com/mobile/` |
| API | `https://yourdomain.com/api/` |

> The mobile app (Android APK / iOS IPA) is published to the app stores separately — see Part 3 below.

---

## PART 1 — Set Up Environment Secrets (REQUIRED FIRST)

Before deploying, set your production secrets in Replit.
Go to the left sidebar → click the **lock icon (Secrets)**.

Add each of these:

### Mandatory Secrets

| Secret Key | Value | Notes |
|-----------|-------|-------|
| `DATABASE_URL` | `postgresql://...` | Your PostgreSQL connection string |
| `SESSION_SECRET` | 64-char random string | Generate: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `JWT_SECRET` | another 64-char string | Generate same way as above |
| `ADMIN_EMAIL` | `admin@yourdomain.com` | First admin login email |
| `ADMIN_PASSWORD` | `YourPassword@123` | First admin login password |
| `NODE_ENV` | `production` | Must be exactly this |

### Optional Secrets (Configure Later in Admin Panel)

| Secret Key | Value |
|-----------|-------|
| `RAZORPAY_KEY_ID` | Your Razorpay key |
| `RAZORPAY_KEY_SECRET` | Your Razorpay secret |
| `STRIPE_SECRET_KEY` | Your Stripe secret |
| `STRIPE_WEBHOOK_SECRET` | Your Stripe webhook secret |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |

---

## PART 2 — Deploy on Replit

### Step 1: Open Deploy Settings

Click the **"Deploy"** button at the top right of the Replit editor.
(It looks like a rocket icon or says "Publish")

### Step 2: Deploy Each App

Replit will show you a list of your apps. Deploy them in this order:

**1. API Server first** (all other apps depend on it)
- Click on **"API Server"**
- Deployment type: **VM** (Always Running) — required for WebSocket / live classes
- Click **Deploy / Publish**
- Wait for it to show **"Live"** status ✅

**2. Website**
- Click on **"ShikshaLok Website"**
- Deployment type: **Static**
- Click **Deploy / Publish** ✅

**3. Admin Panel**
- Click on **"ShikshaLok Admin Panel"**
- Deployment type: **Static**
- Click **Deploy / Publish** ✅

**4. Educator Panel**
- Click on **"ShikshaLok Educator Panel"**
- Deployment type: **Static**
- Click **Deploy / Publish** ✅

**5. Mobile Web App**
- Click on **"ShikshaLok Mobile"**
- Deployment type: **Static** (web version)
- Click **Deploy / Publish** ✅

### Step 3: Verify Default URLs Work

After all deployments are live, Replit gives you URLs like:
- `https://shikshaalok.yourusername.replit.app/website/`
- `https://shikshaalok.yourusername.replit.app/admin/`
- `https://shikshaalok.yourusername.replit.app/api/settings`

Test the API: open `https://your-replit-url.replit.app/api/settings` — you should see JSON data.
Test the website: open `https://your-replit-url.replit.app/website/` — you should see the homepage.

---

## PART 3 — Connect Your Own Domain

### Step A: Add Domain in Replit

1. In Replit, go to **Deploy** settings
2. Click **"Custom Domain"** or **"Add Domain"**
3. Type your domain name: `yourdomain.com`
4. Replit will give you a **CNAME record** to add (example below)

### Step B: Add DNS Records at Your Domain Registrar

Log in to where you bought your domain (GoDaddy, Namecheap, Hostinger, etc.)
Go to **DNS Settings** and add:

```
Type    Host    Value                               TTL
CNAME   @       your-replit-app.replit.app          Auto
CNAME   www     your-replit-app.replit.app          Auto
```

> Replit will give you the exact CNAME value — use that, not a generic one.
> If CNAME for `@` is not allowed by your registrar, use an **A record** instead.

### Step C: Wait for DNS Propagation

DNS can take **5 minutes to 48 hours** to propagate worldwide.
You can check status at: https://dnschecker.org

### Step D: Verify Custom Domain Works

Once DNS is live, your app will be available at:
- `https://yourdomain.com/website/` → Public website
- `https://yourdomain.com/admin/` → Admin panel
- `https://yourdomain.com/educator-panel/` → Educator panel
- `https://yourdomain.com/mobile/` → Mobile web app
- `https://yourdomain.com/api/` → API

SSL (HTTPS) is automatic — Replit handles it for you.

---

## PART 4 — Mobile App: Publish to App Stores

The Expo mobile app needs to be built and submitted to Google Play and Apple App Store separately.

### Prerequisites
- Install EAS CLI: `npm install -g eas-cli`
- Have an Expo account: https://expo.dev
- Have a Google Play developer account ($25 one-time)
- Have an Apple Developer account ($99/year)

### Step 1: Set Your Production Domain

In the project, create `artifacts/mobile/.env`:
```
EXPO_PUBLIC_DOMAIN=yourdomain.com
```

### Step 2: Build for Android (APK / AAB)

```bash
cd artifacts/mobile
eas build --platform android --profile production
```

This creates an AAB file for Google Play.

### Step 3: Build for iOS (IPA)

```bash
cd artifacts/mobile
eas build --platform ios --profile production
```

### Step 4: Submit to Stores

**Android (Google Play):**
```bash
eas submit --platform android
```

**iOS (App Store):**
```bash
eas submit --platform ios
```

---

## PART 5 — After Deployment Checklist

Once everything is deployed, log in to the Admin Panel and configure:

- [ ] **Settings** → Platform name, logo, colors
- [ ] **App Customizer** → Mobile app theme, tabs, home screen
- [ ] **Payment Gateways** → Razorpay or Stripe keys
- [ ] **SMTP Email** → For OTP and notifications (Settings → SMTP)
- [ ] **Website Config** → Hero section, featured courses, testimonials
- [ ] **Legal Pages** → Privacy Policy, Terms of Service
- [ ] **Social Links** → Facebook, Instagram, YouTube, etc.

---

## PART 6 — Troubleshooting

| Problem | Fix |
|---------|-----|
| White screen on website | Check that the Website artifact deployed successfully |
| API returning 500 errors | Check that `DATABASE_URL` secret is set correctly |
| Can't log in to Admin Panel | Make sure `ADMIN_EMAIL` and `ADMIN_PASSWORD` secrets are set |
| Custom domain not working | DNS changes can take up to 48 hours to propagate |
| Mobile app crashes | Check `EXPO_PUBLIC_DOMAIN` is set to your production domain |
| Live classes not working | Make sure API Server is deployed as **VM** (not autoscale) |
| Images not loading | Check the uploads directory permissions and `UPLOADS_DIR` secret |

---

## Quick Reference — Default Admin Login

After first deployment, log in at `https://yourdomain.com/admin/` with:
- **Email**: whatever you set as `ADMIN_EMAIL` secret
- **Password**: whatever you set as `ADMIN_PASSWORD` secret

---

*Generated for ShikshaLok — Full-stack EdTech Platform*
