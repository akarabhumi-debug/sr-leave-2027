# System Resolution — Leave Record 2027 (Firebase Firestore Realtime Edition)

Production-ready team leave management web application for **System Resolution (17 employees)** tracking **2027** leaves with **BOT Holidays 2027 (18 days)**, **50% H1 Rule Tracker**, **Firebase Firestore Realtime Sync (`onSnapshot` + `writeBatch`)**, and **3-sheet Excel Export (`.xlsx`)**.

## Tech Stack
- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Database & Realtime:** Firebase Firestore (`firebase` modular SDK: `onSnapshot`, `setDoc`, `deleteDoc`, `writeBatch`)
- **Excel Export:** `xlsx` (SheetJS)
- **Typography:** Inter + Noto Sans Thai (self-hosted via `@fontsource`)

## Firestore Data Model
- **Collection:** `leave_entries_2027`
- **Deterministic Document ID:** `${emp_id}_${leave_date}` (e.g. `11314408_2027-01-14`) — guarantees uniqueness per employee per day with zero concurrent overwrite conflicts.
- **Document Fields:**
  - `emp_id`: 8-digit Employee ID (`string`)
  - `leave_date`: `"YYYY-MM-DD"` in 2027 (`string`)
  - `leave_type`: `'V' | 'S' | 'G' | 'T' | 'P'`
  - `duration`: `'FULL' | 'AM' | 'PM'`
  - `remark`: optional note (`string`, max 200 chars)
  - `updated_at`: Firestore `serverTimestamp()`
- **Static Config (`src/constants/leaveConfig.ts`):** All 17 employees (Lead + Team 1–4) and 18 BOT 2027 holidays load instantly with zero extra Firestore reads.

## Setup & Deploy (Firebase Spark Plan + Vercel)

### 1. Create Firebase Project & Firestore Database
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project (free **Spark Plan** — no auto-pause).
2. Open **Build → Firestore Database → Create database** (recommended region: `asia-southeast1` Singapore).
3. Open the **Rules** tab, paste the contents of [`firestore.rules`](./firestore.rules), and click **Publish**.
4. Go to **Project Settings → Your apps → Web (`</>`)** to get your Firebase Web App config values.

### 2. Local Development
```bash
npm install
cp .env.example .env.local
# Fill in all 6 NEXT_PUBLIC_FIREBASE_* values in .env.local
npm run dev
```

### 3. Verify Build
```bash
npm run typecheck
npm run lint
npm run build
```

### 4. Deploy on Vercel
1. Import this GitHub repository in [Vercel](https://vercel.com/new).
2. Add the 6 Environment Variables from `.env.example`:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
3. Deploy and share the URL with all 17 team members.
