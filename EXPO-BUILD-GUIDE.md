# ShikshaLok — Step-by-Step Expo APK & AAB Build Guide

This guide covers building the ShikshaLok mobile app (.apk for testing,
.aab for Google Play Store) using Expo EAS Build.

---

## Prerequisites — Install on Your Computer

You need **Node.js 18+** installed on your computer (not the server).

```bash
node --version    # Must be 18 or higher
npm --version
```

Install the EAS CLI globally:
```bash
npm install -g eas-cli
```

Verify EAS installed:
```bash
eas --version
```

---

## Step 1 — Create a Free Expo Account

1. Go to **https://expo.dev** and click **Sign Up**
2. Create a free account (email + password)
3. Verify your email

Then log in from your terminal:
```bash
eas login
```
Enter your Expo email and password when prompted.

---

## Step 2 — Download and Prepare the Project

Download the project code from Replit (ZIP or git clone), then:

```bash
# Go into the mobile app folder (this is a monorepo)
cd path/to/project/artifacts/mobile
```

Install dependencies (from the project root, not the mobile folder):
```bash
cd path/to/project    # monorepo root
npm install -g pnpm   # if pnpm not installed
pnpm install          # installs all workspace dependencies
```

---

## Step 3 — Update app.json for Production

Open `artifacts/mobile/app.json` and make these changes:

### 3a. Add your Android package name and iOS bundle ID

```json
{
  "expo": {
    "name": "ShikshaLok",
    "slug": "mobile",
    "version": "1.0.0",
    "android": {
      "package": "com.shikshaalok.app",
      "versionCode": 1,
      "softwareKeyboardLayoutMode": "pan",
      "navigationBar": {
        "barStyle": "dark-content",
        "backgroundColor": "#08080f"
      }
    },
    "ios": {
      "bundleIdentifier": "com.shikshaalok.app",
      "supportsTablet": false
    }
  }
}
```

> **Important**: Replace `com.shikshaalok.app` with your preferred package name
> (e.g., `com.yourcompany.shikshaalok`). Use reverse domain format.
> Once submitted to Play Store, this CANNOT be changed.

### 3b. Change the expo-router origin to your domain

Find this section in app.json:
```json
"plugins": [
  [
    "expo-router",
    {
      "origin": "https://replit.com/"
    }
  ],
```

Change `"https://replit.com/"` to your production domain:
```json
"plugins": [
  [
    "expo-router",
    {
      "origin": "https://yourdomain.com"
    }
  ],
```

---

## Step 4 — Create eas.json

Create a file called `eas.json` inside the `artifacts/mobile/` folder:

```json
{
  "cli": {
    "version": ">= 16.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      },
      "env": {
        "EXPO_PUBLIC_DOMAIN": "yourdomain.com",
        "EXPO_PUBLIC_API_URL": "https://yourdomain.com"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      },
      "env": {
        "EXPO_PUBLIC_DOMAIN": "yourdomain.com",
        "EXPO_PUBLIC_API_URL": "https://yourdomain.com"
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

> Replace `yourdomain.com` with your actual domain (e.g., `shikshaalok.io`)

---

## Step 5 — Initialize EAS in the Project

From inside the `artifacts/mobile/` folder:

```bash
cd artifacts/mobile
eas init
```

This will:
- Ask you to confirm the project name → press Enter to keep "ShikshaLok"
- Link the project to your Expo account
- Add an `extra.eas.projectId` to your app.json automatically

---

## Step 6 — Build APK (for Testing / Direct Install on Android)

APK files can be installed directly on any Android phone without going through the Play Store. Good for testing.

```bash
cd artifacts/mobile
eas build --platform android --profile preview
```

What happens:
1. EAS uploads your code to Expo's cloud build servers (free tier available)
2. Build takes **10–20 minutes** on Expo's servers
3. When done, you get a **download link** for the `.apk` file
4. Download it and install on your Android phone

> **If asked "Generate a new Android Keystore?"** → press **Y** (Yes).
> EAS will manage the signing key for you automatically.

---

## Step 7 — Build AAB (for Google Play Store)

AAB (Android App Bundle) is required for Google Play Store uploads.

```bash
cd artifacts/mobile
eas build --platform android --profile production
```

This creates a `.aab` file — download it from the Expo dashboard at **https://expo.dev**.

---

## Step 8 — Download Your Build

1. Go to **https://expo.dev/accounts/[your-username]/projects/mobile/builds**
2. Find your completed build
3. Click **Download** to get the `.apk` or `.aab` file

Or the CLI will print the download URL directly when the build finishes.

---

## Step 9 — Install APK on Android Phone (Testing)

**Method 1 — Direct link** (EAS sends a QR code to your build page):
- Go to the build in expo.dev → click "Install" → scan the QR code on your phone

**Method 2 — USB transfer**:
1. Transfer the `.apk` file to your phone
2. On your phone: Settings → Security → Enable "Install from unknown sources"
3. Open the `.apk` file with your file manager
4. Tap Install

---

## Step 10 — Upload AAB to Google Play Store

1. Go to **https://play.google.com/console** and create a developer account ($25 one-time fee)
2. Create a new app → name it "ShikshaLok"
3. Go to **Release → Production → Create new release**
4. Upload the `.aab` file
5. Fill in store listing (title, description, screenshots)
6. Submit for review (takes 1–3 days)

---

## Common Errors and Fixes

### Error: "Project not found" or "Unauthorized"
```bash
eas login   # Log in again
```

### Error: "No android.package in app.json"
Make sure you added `"package": "com.shikshaalok.app"` to the android section in app.json (Step 3a).

### Error: "eas-cli version mismatch"
```bash
npm install -g eas-cli@latest
```

### Error: "pnpm not found" during build
Add this to your `eas.json` under each build profile:
```json
"buildType": "apk",
"env": {
  "npm_config_yes": "true"
}
```

### Error: Build fails with "Metro bundler error"
This usually means an import is wrong. Run locally first to check:
```bash
cd artifacts/mobile
npx expo start
```
Fix any errors shown, then rebuild.

### Error: "Cannot resolve module @workspace/..."
The monorepo workspace packages need to be installed. From the project root:
```bash
pnpm install
pnpm --filter @workspace/mobile run build  # pre-check
```

### App shows wrong API URL / can't connect to backend
Make sure in `eas.json` the `env` section has:
```json
"EXPO_PUBLIC_DOMAIN": "yourdomain.com",
"EXPO_PUBLIC_API_URL": "https://yourdomain.com"
```
And that your Hostinger server is running and accessible on that domain.

---

## Build Profiles Summary

| Profile | Command | Output | Use for |
|---------|---------|--------|---------|
| `preview` | `eas build --platform android --profile preview` | `.apk` | Testing on real devices |
| `production` | `eas build --platform android --profile production` | `.aab` | Google Play Store |

---

## iOS Build (App Store) — Optional

Requires a paid Apple Developer account ($99/year).

```bash
eas build --platform ios --profile production
```

You will need to provide:
- Apple Developer Team ID
- Bundle Identifier (set in app.json as `ios.bundleIdentifier`)
- EAS will guide you through provisioning profiles automatically

---

## Free Tier Limits on Expo EAS

| Feature | Free Tier |
|---------|-----------|
| Android builds | Unlimited (with queue) |
| iOS builds | 30 builds/month |
| Build time | Standard queue (can be slow) |
| Storage | 1 GB |

For faster builds, upgrade to Expo's paid plan at expo.dev.

---

## Summary Checklist

- [ ] Created account at expo.dev
- [ ] Installed eas-cli (`npm install -g eas-cli`)
- [ ] Logged in (`eas login`)
- [ ] Added `android.package` to app.json
- [ ] Changed expo-router `origin` to your domain
- [ ] Created `eas.json` with correct domain in env vars
- [ ] Ran `eas init` inside `artifacts/mobile/`
- [ ] Built APK: `eas build --platform android --profile preview`
- [ ] Built AAB: `eas build --platform android --profile production`
- [ ] Downloaded build from expo.dev
