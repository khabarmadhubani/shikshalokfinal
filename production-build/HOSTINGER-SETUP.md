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

Two SQL files are included in this package:

| File | Purpose |
|------|---------|
| `database-schema.sql` | Creates all tables (no data) — use this for a fresh install |
| `database-full-dump.sql` | Schema + all current data — use this to restore the full database |

### Option A — Fresh Install (recommended for new servers)

Connect to your PostgreSQL database and run the schema file:

```bash
psql "$DATABASE_URL" -f database-schema.sql
```

Or from inside psql:
```sql
\i /path/to/database-schema.sql
```

Then start the server — it will seed the default admin user automatically on first boot.

### Option B — Full Restore (copies all existing data)

```bash
psql "$DATABASE_URL" -f database-full-dump.sql
```

### Option C — Via pgAdmin or Hostinger DB Panel

1. Open pgAdmin or Hostinger's database manager
2. Select your database → **Query Tool**
3. Open `database-schema.sql` (or `database-full-dump.sql`) and click **Run**

> **Hostinger Tip**: If using Hostinger's managed PostgreSQL, go to **Databases → phpPgAdmin** and use the SQL tab to paste and run the contents of `database-schema.sql`.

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
