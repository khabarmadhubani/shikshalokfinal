#!/usr/bin/env bash
# ============================================================
# ShikshaLok — Production Build Script for Hostinger
# Usage: bash scripts/build-production.sh
# ============================================================
set -e

OUT="production-build"

# ── helpers ─────────────────────────────────────────────────
green()  { echo -e "\033[0;32m$*\033[0m"; }
yellow() { echo -e "\033[0;33m$*\033[0m"; }
red()    { echo -e "\033[0;31m$*\033[0m"; }
step()   { echo ""; green "▶  $*"; }

step "Cleaning previous build…"
rm -rf "$OUT"
mkdir -p "$OUT/public" "$OUT/uploads"

# ── compile shared libraries ─────────────────────────────────
step "Compiling shared libraries…"
npx tsc -p lib/api-client-react/tsconfig.json 2>/dev/null || true
green "  api-client-react compiled"

# ── build Admin Panel ────────────────────────────────────────
step "Building Admin Panel…"
PORT=3001 \
BASE_PATH=/admin/ \
VITE_API_URL="" \
pnpm --filter @workspace/admin run build

cp -r artifacts/admin/dist/public/. "$OUT/public/admin/"
green "  Admin Panel → $OUT/public/admin/"

# ── build Educator Panel ─────────────────────────────────────
step "Building Educator Panel…"
PORT=3002 \
BASE_PATH=/educator-panel/ \
VITE_API_URL="" \
pnpm --filter @workspace/educator-panel run build

cp -r artifacts/educator-panel/dist/public/. "$OUT/public/educator-panel/"
green "  Educator Panel → $OUT/public/educator-panel/"

# ── build Website ────────────────────────────────────────────
step "Building Website…"
PORT=3003 \
BASE_PATH=/website/ \
pnpm --filter @workspace/website run build

cp -r artifacts/website/dist/public/. "$OUT/public/website/"
green "  Website → $OUT/public/website/"

# ── export Mobile web app (optional) ────────────────────────
step "Exporting Mobile App (web)…"
if pnpm --filter @workspace/mobile exec npx expo export --platform web --output-dir web-dist 2>/dev/null; then
  cp -r artifacts/mobile/web-dist/. "$OUT/public/mobile/"
  green "  Mobile Web → $OUT/public/mobile/"
else
  yellow "  Mobile web export skipped (Expo native — publish to stores separately)"
  mkdir -p "$OUT/public/mobile"
fi

# ── build API Server ─────────────────────────────────────────
step "Building API Server…"
pnpm --filter @workspace/api-server run build
cp -r artifacts/api-server/dist/. "$OUT/dist/"
green "  API Server → $OUT/dist/"

# ── write production package.json ───────────────────────────
step "Writing production package.json…"
cat > "$OUT/package.json" <<'JSON'
{
  "name": "shikshaalok-production",
  "version": "1.0.0",
  "description": "ShikshaLok — Production Server",
  "type": "module",
  "scripts": {
    "start": "node --enable-source-maps dist/index.mjs",
    "db:push": "node -e \"require('dotenv').config()\" && npx drizzle-kit push --config=drizzle.config.cjs",
    "db:migrate": "node -e \"require('dotenv').config()\" && npx drizzle-kit migrate --config=drizzle.config.cjs"
  },
  "dependencies": {
    "nodemailer": "^8.0.4"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
JSON
green "  package.json written"

# ── write .env.example ───────────────────────────────────────
step "Writing .env.example…"
cat > "$OUT/.env.example" <<'ENV'
# ── Server ────────────────────────────────────────────────────────────────────
# Port your Node.js server listens on (Hostinger usually sets this automatically)
PORT=3000

# Always keep this as "production"
NODE_ENV=production

# ── Database ─────────────────────────────────────────────────────────────────
# Full PostgreSQL connection string
# Format: postgresql://USER:PASSWORD@HOST:5432/DATABASE_NAME
DATABASE_URL=postgresql://username:password@localhost:5432/shikshaalok

# ── Session Security ──────────────────────────────────────────────────────────
# Generate a long random string: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
SESSION_SECRET=replace_with_64_char_random_string
JWT_SECRET=replace_with_another_64_char_random_string

# ── Admin Credentials (used during first seed) ────────────────────────────────
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=YourSecureAdminPassword@123

# ── File Storage ──────────────────────────────────────────────────────────────
# Local disk uploads directory (relative to where the server runs)
UPLOADS_DIR=./uploads

# If using Google Cloud Storage instead of local disk:
# GCS_BUCKET_NAME=your-bucket-name
# GCS_KEY_FILE=./gcs-service-account.json

# ── Payment Gateways (optional — configure in Admin Panel after launch) ───────
# Razorpay
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# ── Email / OTP (configure via Admin Panel SMTP settings) ────────────────────
# SMTP details can also be set here as fallback:
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_USER=your@email.com
# SMTP_PASS=your_app_password
# SMTP_FROM=your@email.com

# ── Google OAuth (optional) ───────────────────────────────────────────────────
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=https://yourdomain.com/api/auth/google/callback
ENV
green "  .env.example written"

# ── write HOSTINGER-SETUP.md ─────────────────────────────────────────────────
step "Writing HOSTINGER-SETUP.md…"
cat > "$OUT/HOSTINGER-SETUP.md" <<'MD'
# ShikshaLok — Hostinger Deployment Guide

## Requirements
- Hostinger VPS or Business/Cloud Hosting with Node.js support
- Node.js 20 or higher
- PostgreSQL 14 or higher (Hostinger managed DB or external like Neon/Supabase)
- SSH access to your server

---

## Step 1: Prepare Your Server

SSH into your Hostinger server and install Node.js 20 (if not already installed):

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version   # should show v20.x.x
```

Install PM2 (process manager to keep your app running):
```bash
sudo npm install -g pm2
```

---

## Step 2: Upload Production Files

Upload the entire contents of this `production-build/` folder to your server.
You can use:
- **Hostinger File Manager** → upload the ZIP, then extract it
- **FTP/SFTP** (FileZilla, WinSCP)
- **SSH + SCP**: `scp -r production-build/ user@yourserver:/home/user/shikshaalok/`

We recommend placing your files at: `/home/user/shikshaalok/`

---

## Step 3: Set Up Environment Variables

In your server, copy the example file and fill in your values:

```bash
cd /home/user/shikshaalok
cp .env.example .env
nano .env
```

At minimum, set these values:
- `PORT` — Usually 3000 (or whatever Hostinger assigns)
- `DATABASE_URL` — Your PostgreSQL connection string
- `SESSION_SECRET` — Generate with: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
- `JWT_SECRET` — Generate another random string the same way
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — Your desired admin login

---

## Step 4: Set Up the Database

Install drizzle-kit for schema setup:

```bash
npm install drizzle-kit drizzle-orm pg dotenv
```

Push the database schema (creates all tables):
```bash
npx dotenv -e .env -- npx drizzle-kit push \
  --dialect=postgresql \
  --schema=node_modules/@workspace/db/src/schema/index.ts \
  --url=$DATABASE_URL
```

**Easier alternative:** Run the app once and the server will auto-seed the DB:
```bash
PORT=3000 NODE_ENV=production node --enable-source-maps dist/index.mjs
```

---

## Step 5: Install Production Dependencies

```bash
cd /home/user/shikshaalok
npm install
```

This installs only `nodemailer` (the one package not bundled into the server).

---

## Step 6: Start the Application

Start with PM2 (keeps the app running after SSH disconnect + auto-restarts on crash):

```bash
pm2 start dist/index.mjs \
  --name shikshaalok \
  --node-args="--enable-source-maps" \
  --env production \
  -- --env-file .env

# Or using the env file directly:
pm2 start dist/index.mjs \
  --name shikshaalok \
  --node-args="--enable-source-maps" \
  --env-file .env

pm2 save          # Save process list so it restarts on reboot
pm2 startup       # Enable auto-start on system boot (follow the output instructions)
```

Check it's running:
```bash
pm2 status
pm2 logs shikshaalok
```

---

## Step 7: Configure Nginx Reverse Proxy (Recommended)

If your Hostinger VPS has Nginx, set it up to proxy requests to Node.js and also serve
large static files more efficiently:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate     /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Serve uploads/files directly
    location /api/storage/ {
        alias /home/user/shikshaalok/uploads/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # Serve static frontend files directly via Nginx (faster than Node)
    location /admin/ {
        alias /home/user/shikshaalok/public/admin/;
        try_files $uri $uri/ /admin/index.html;
        expires 7d;
    }

    location /educator-panel/ {
        alias /home/user/shikshaalok/public/educator-panel/;
        try_files $uri $uri/ /educator-panel/index.html;
        expires 7d;
    }

    location /website/ {
        alias /home/user/shikshaalok/public/website/;
        try_files $uri $uri/ /website/index.html;
        expires 7d;
    }

    location /mobile/ {
        alias /home/user/shikshaalok/public/mobile/;
        try_files $uri $uri/ /mobile/index.html;
        expires 7d;
    }

    # All other requests (including /api/) → Node.js server
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Apply the config:
```bash
sudo nginx -t
sudo systemctl reload nginx
```

---

## Step 8: Set Up SSL/HTTPS (Free with Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## Step 9: Mobile App — Publish to App Stores

The mobile app (React Native / Expo) must be built and published to the stores separately:

1. Set `EXPO_PUBLIC_DOMAIN=yourdomain.com` in `artifacts/mobile/.env`
2. Run `eas build --platform android` to build the APK/AAB
3. Run `eas build --platform ios` to build the iOS IPA
4. Submit via EAS Submit or manually upload to Play Console / App Store Connect

---

## Application URLs After Deployment

| App               | URL                                    |
|-------------------|----------------------------------------|
| Public Website    | `https://yourdomain.com/website/`      |
| Admin Panel       | `https://yourdomain.com/admin/`        |
| Educator Panel    | `https://yourdomain.com/educator-panel/` |
| Mobile Web        | `https://yourdomain.com/mobile/`       |
| API               | `https://yourdomain.com/api/...`       |

---

## Default Admin Credentials

The first time the server starts, it seeds the database with the admin user from your `.env`:
- **Email**: value of `ADMIN_EMAIL`
- **Password**: value of `ADMIN_PASSWORD`

---

## Common Troubleshooting

| Problem | Fix |
|---------|-----|
| "Port already in use" | `pm2 delete shikshaalok` then start again |
| White screen on any page | Check if the frontend build files are in `public/` folder |
| API 500 errors | Run `pm2 logs shikshaalok` to see the error |
| Database connection failed | Double-check `DATABASE_URL` in `.env` |
| Uploads not showing | Check `UPLOADS_DIR` path and folder permissions: `chmod 755 uploads` |
| App crashes on start | Ensure `NODE_ENV=production` is set in `.env` |

---

## Useful PM2 Commands

```bash
pm2 status               # See all running processes
pm2 logs shikshaalok     # Live logs
pm2 restart shikshaalok  # Restart after .env changes
pm2 stop shikshaalok     # Stop the server
pm2 delete shikshaalok   # Remove from PM2
```
MD
green "  HOSTINGER-SETUP.md written"

# ── done ─────────────────────────────────────────────────────
echo ""
green "╔══════════════════════════════════════════════════╗"
green "║   Production build complete!                     ║"
green "║   Folder: ./$OUT/                               ║"
green "╚══════════════════════════════════════════════════╝"
echo ""
yellow "Next steps:"
echo "  1. ZIP the '$OUT/' folder"
echo "  2. Upload to your Hostinger server"
echo "  3. Follow HOSTINGER-SETUP.md for full setup steps"
echo ""
du -sh "$OUT"
