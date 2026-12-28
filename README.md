# System Resolution — Leave Record 2027

Production-ready team leave management web application for **System Resolution (17 employees)** tracking **2027** leaves with **BOT Holidays 2027 (18 days)**, **50% H1 Rule Tracker**, **Supabase Realtime Sync**, and **3-sheet Excel Export (`.xlsx`)**.

## Tech Stack
- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Database & Realtime:** Supabase (PostgreSQL + `@supabase/supabase-js` Realtime)
- **Excel Export:** `xlsx` (SheetJS)
- **Typography:** Inter + Noto Sans Thai

## Quick Start

### 1. Install Dependencies
```bash
npm install
# or
bun install
```

### 2. Configure Supabase
1. Create a new project on [Supabase](https://supabase.com).
2. Open **SQL Editor** in Supabase and run the entire [`supabase/schema.sql`](./supabase/schema.sql) file. This creates:
   - `employees` (seeded with all 17 Employee IDs grouped into Lead and Team 1–4)
   - `bot_holidays` (seeded with all 18 BOT holidays for 2027)
   - `leave_entries` (with 2027 date constraints, `REPLICA IDENTITY FULL`, Realtime publication, and RLS policies)
3. Copy `.env.example` to `.env.local` and paste your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key-here
   ```

> **Note:** If `.env.local` is not configured yet, the app automatically runs in local preview mode using `localStorage` so you can test the UI immediately before connecting Supabase.

### 3. Run Locally
```bash
npm run dev
```

### 4. Build & Verify
```bash
npm run typecheck
npm run lint
npm run build
```

## Deploy to Vercel
1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy and test login with an 8-digit Employee ID (e.g. `11148780`) on desktop and mobile simultaneously to verify Realtime sync and Excel export.
