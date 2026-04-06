# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Full SaaS EdTech platform (Unacademy-style) with an Expo mobile app, a React/Vite admin panel, educator panel, and a public-facing marketing website. The admin includes an App Customizer page for controlling the mobile app's hero banner, tab navigation, payment gateways, and feature toggles, plus a Website Customizer for editing all public website content. Mobile has real authentication, full course player with prev/next/fullscreen controls, feedback modal (1-5 star rating + comment), and a doubt/chat modal with polling-based real-time thread updates. Admin and educator panels have Feedback and Doubts/Chat pages for viewing and responding to student submissions. Full in-app WebRTC live class system: educator broadcasts via WebRTC (educator panel LiveRoom), students join via WebRTC viewer (website LiveRoom), mobile students join via in-app WebView. Socket.IO signaling server on /api/socket.io handles room management, chat, raise-hand, polls, kick, and mute-all. **Recording & Replay system**: MediaRecorder captures educator's stream automatically when "Go Live" is clicked (with on/off toggle), uploads to Google Cloud Storage (Replit Object Storage) on session end, metadata stored in `recorded_sessions` DB table. Students watch replays in the Dashboard → "Recorded Classes" tab (inline player with speed control) or at /recordings.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port from $PORT)
│   ├── admin/              # React + Vite admin panel (dark indigo theme)
│   └── mobile/             # Expo app (dark premium theme)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json      # Shared TS options (composite, bundler, es2022)
├── tsconfig.json           # Root TS project references
└── package.json
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. Always typecheck from root: `pnpm run typecheck` (runs `tsc --build --emitDeclarationOnly`).

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes in `src/routes/`, uses `@workspace/db`.

- Entry: `src/index.ts` — reads `PORT`, starts Express, calls `seed()`
- Routes mounted in `src/routes/index.ts`:
  - `GET /health`
  - `GET/POST/PUT/DELETE /users`
  - `GET/POST/PUT/DELETE /courses`
  - `GET/POST/DELETE /courses/:id/lessons` — video/pdf/quiz lessons
  - `GET/POST/PUT/DELETE /tests`
  - `GET/POST/DELETE /tests/:id/questions` — MCQ questions
  - `GET /analytics/dashboard`
  - `GET/PUT /settings`
  - `POST /upload/video` — multer; accepts MP4/WebM/OGG/MOV up to 500 MB; saves to `./uploads/`; returns `{url, filename, size, mimetype}`
  - `POST /upload/pdf` — multer; accepts PDF only up to 100 MB; saves to `./uploads/`; returns `{url, filename, size, mimetype}`
  - `GET /uploads/:file` — serves uploaded video/PDF files as static assets
  - `POST /recordings/upload-url` — generates GCS presigned PUT URL for client-side upload
  - `GET /recordings` — list all recordings (with optional `?sessionId=` filter)
  - `POST /recordings` — save recording metadata (videoPath, mimeType, duration, size, sessionId, title)
  - `GET /recordings/:id` — get single recording
  - `DELETE /recordings/:id` — delete recording
  - `GET /recordings/:id/stream` — proxy-stream recording from GCS
  - `POST /storage/uploads/request-url` — generic object-storage presigned URL
  - `GET /storage/public-objects/*` — serve public GCS objects
  - `GET /storage/objects/*` — serve private GCS objects
- Seed (`src/seed.ts`): resilient re-seeding — checks each table separately and re-seeds if empty even when users exist. Seeds courses, tests, questions, and lessons with direct MP4 video URLs (Google CDN).
- **IMPORTANT**: POST /api/courses always overrides `status` to `"draft"` — use PUT to publish.
- **IMPORTANT**: No `zod` package — use manual validation only.

### `lib/db` (`@workspace/db`)

Drizzle ORM + PostgreSQL. Exports client instance and schema models.

- Schema tables: `usersTable`, `coursesTable`, `testsTable`, `testQuestionsTable`, `courseLessonsTable`, `settingsTable`, `educatorFeaturesTable`, `recordedSessionsTable`
- `settingsTable`: stores global config including `educatorPanelFeatures` (JSON text) — default feature flags for all educators
- `educatorFeaturesTable`: `(id serial, educatorId integer unique, features text JSON, createdAt, updatedAt)` — per-educator feature overrides; merged with global defaults on read
- Production migrations: `pnpm --filter @workspace/db run push`

### `artifacts/admin` (`@workspace/admin`)

React + Vite admin panel. Port from `$PORT`. Preview at `/admin/`.

**Credentials** (sessionStorage-based RBAC):
- Super Admin: `admin@shikshaalok.com` / `Admin@1234`
- Sub Admin: `subadmin@shikshaalok.com` / `Sub@1234`
- Moderator: `mod@shikshaalok.com` / `Mod@1234`

**Features:**
- Course CRUD with status management (draft → published)
- Course Content Manager: Videos/PDFs/Quizzes tabs, add/delete lessons
- AddVideoModal: real file upload via XHR to `POST /api/upload/video` (multer, 500 MB limit); drag-and-drop zone; real upload progress bar; auto-fills title from filename
- AddPDFModal: real PDF file upload via XHR to `POST /api/upload/pdf` (multer, 100 MB limit); drag-and-drop zone; real upload progress bar; auto-fills title from filename
- AddQuizModal: 2-step inline quiz builder — Step 1: title/duration; Step 2: add MCQ questions with 4 options, correct-answer selector, optional explanation; saves as JSON in `content` column
- Test management with per-test question banks
- User management with role/status filters
- Analytics dashboard
- Settings
- Educators page: list of educators + **Panel Features tab** — per-educator feature control with dropdown selector ("Global Default" or individual educator), feature toggles, "Reset to Global Default" button, custom override badge
- React Query with `staleTime: 0`, `refetchOnWindowFocus: true`, 30s polling

**API calls**: relative `/api/...` paths (same-origin via Replit proxy)

### `artifacts/mobile` (`@workspace/mobile`)

Expo app. Port from `$PORT`. Preview at `/mobile/`.

**API**: `EXPO_PUBLIC_DOMAIN=$REPLIT_DEV_DOMAIN` (no protocol prefix), `lib/api.ts` prepends `https://`. Uses `cache: "no-store"` for all fetches.

**Key files:**
- `context/AppContext.tsx` — fetches `/api/courses?status=published&limit=50`, polls every 30s, AppState foreground listener, `refreshCourses()`
- `app/(tabs)/` — tab screens: home, courses, learn (reels), tests, profile
- `app/course/[id].tsx` — course detail: Videos/PDFs/Tests/About tabs, fetches `/api/courses/:id/lessons`
- `app/test/[id].tsx` — test runner: countdown timer, MCQ navigation, negative marking, results review
- `app/ai-doubt.tsx` — AI doubt solver chat interface
- `app/analytics.tsx` — performance analytics (study hours, streak, XP, subject bars)
- `app/bookmarks.tsx` — saved courses
- `app/leaderboard.tsx` — weekly/monthly/all-time podium + list
- `app/streak.tsx` — streak calendar, daily goals, achievements
- `app/notifications.tsx` — notifications list
- `components/VideoPlayerModal.tsx` — full-screen video player using `expo-video` (native) + HTML5 `<video>` (web); custom controls: play/pause, seek slider, ±10s skip, speed selector (0.5x–2x), tap-to-toggle overlay
- `app/course/[id].tsx` hero: if `course.introVideoUrl` is set, play button shows "Intro" and opens the intro video; otherwise falls back to first lesson video

**Installed packages:**
- `expo-video@~3.0.16` — video playback (replaces deprecated `expo-av`; SDK53-compatible version)
- `@react-native-community/slider` — seek bar in VideoPlayerModal (native only)
- `expo-web-browser` — PDF opening
- `react-native-keyboard-controller`, `react-native-webview`, etc.

**app.json plugins**: `expo-router`, `expo-font` (Ionicons.ttf), `expo-web-browser`, `expo-video`

**Rules:**
- Only Ionicons used throughout (no other icon sets)
- `USE_NATIVE_DRIVER = Platform.OS !== "web"`
- Web: 67px top padding offset; tab bar: 84px web / `60 + insets.bottom` native
- NEVER create `app.config.ts`
- NEVER use emojis in UI

**Screens:**
- Home: banner, category filter chips, course cards with bookmark
- Courses: search, category filter, "4 courses found", course cards
- Learn: Unacademy-style vertical reels ("Short Lessons") with like/save/views
- Tests: mock tests list with difficulty badges, negative marking info
- Profile: Guest User, Level/Streak/Courses/Lessons stats, Saved Courses, Analytics, Leaderboard links
- Leaderboard: top-3 podium (gold/silver/bronze), full list with XP and streak
- Streak: 7-day fire icons, daily goal progress bar, achievements
- Analytics: study hours, lessons done, streak days, XP earned, weekly chart, subject bars
- AI Doubt Solver: chat UI with suggestion chips and send button
- Bookmarks: empty state with "No saved courses yet"

### `artifacts/website` (`@workspace/website`)

React + Vite public-facing marketing website. Port from `$PORT`. Preview at `/website/`.

**Pages:**
- `/` — Home: hero (from `websiteConfig`), categories, featured courses from API, educators, testimonials, how-it-works
- `/courses` — Course listing with search/category/sort filters, real API data
- `/courses/:id` — Course detail with video preview, enroll CTA, educator info
- `/auth` — Login/Signup tabs (UI)
- `/dashboard` — Student dashboard (UI with demo data)

**Data sources:**
- `useGetSettings()` — provides `platformName`, `logoUrl`, and `websiteConfig` (JSON string)
- `useListCourses()` — real course data
- `websiteConfig` JSON fields: `hero`, `categories`, `testimonials`, `seo`, `footer`, `announcement`, `featuredTitle`, `educatorsTitle`

**Features:** dark/light mode toggle, sticky navbar with logo from settings, loading skeletons, responsive, course preview modal, announcement banner

**hooks:** `src/hooks/use-settings.ts` — `useParsedSettings()` parses `websiteConfig` JSON

**Admin control:** All website content (hero text, categories, testimonials, SEO, footer, announcement) editable via **Admin Panel → Website Customizer** page. Changes saved to `settings.websiteConfig` in DB, reflected on website immediately.

---

## Database State

Current DB courses (may vary on restarts — seed is resilient):
- Course 1: Complete Mathematics for JEE 2025 (Mathematics, published, premium, ₹2999)
- Course 7: Physics Mechanics Mastery (Physics, published, ₹1999)
- Course 8: Organic Chemistry Fundamentals (Chemistry, published, ₹1499)
- Course 9: Python for Data Science (CS, published, free)

MP4 sample videos: `commondatastorage.googleapis.com/gtv-videos-bucket/sample/` (BigBuckBunny.mp4, ElephantsDream.mp4, ForBiggerBlazes.mp4, TearsOfSteel.mp4, ForBiggerFun.mp4, ForBiggerJoyrides.mp4, VolkswagenGTIReview.mp4)

PDF sample: `https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-sample.pdf`
