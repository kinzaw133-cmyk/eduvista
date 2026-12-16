# EduVista™ — School Management System

A full-stack Next.js 15 + Supabase school management platform featuring role-based portals for **Principal (Admin)**, **Teacher**, **Student**, and **Parent**.

## Key Features

- **Role-Based Portals & Supabase Auth + RLS**
  - **Admin / Principal (`/admin`)**: Interactive campus overview, analytics & revenue charts, faculty management (`/admin/teachers`) with Overall & Specialized profiles and login linking, student enrollment & fee collection (`/admin/students`) with CSV export and student/parent login linking, classroom & subject management (`/admin/classes`), weekly timetable manager (`/admin/timetable`), teacher daily schedules (`/teacher/schedule`), persisted roles & permissions matrix + audit log (`/admin/permissions`), and school notice board (`/announcements`).
  - **Teacher (`/teacher`)**: Faculty landing dashboard (`/teacher`) with attendance & assignment charts, daily attendance marker (`/teacher/attendance`) with CSV export, homework publisher & student submission grading (`/teacher/assignments`), and subject gradebook / marks entry (`/teacher/results`) with automatic grading (`A+`–`F`) and CSV export.
  - **Student & Parent (`/student`)**: Live attendance tracker, exam results & printable official **Report Card**, fee installment ledger & printable official **Fee Receipt Voucher** (`/receipts/[id]`), homework link submission, class timetable, BISE admit card/marksheet access, and notice board.
  - **Queries Chat & Instant Assistant (`/queries`)**: Live Supabase Realtime thread chat (`postgres_changes`) between students, parents, teachers, and admins, plus a context-aware EduVista Chatbot widget.
- **Preview & Production Modes**
  - Runs immediately with local preview sample stores when Supabase environment variables are not configured, or connects directly to PostgreSQL + Row Level Security (RLS) when Supabase keys are supplied.

## Tech Stack

- **Framework**: Next.js 15 (App Router, Server Actions, React 19)
- **Database & Auth**: Supabase (`@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL RLS, Realtime)
- **Styling & UI**: Tailwind CSS, React Icons (`react-icons/lu`), SweetAlert2

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   - Copy `.env.example` to `.env.local`:
     ```env
     NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
     NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-SUPABASE-ANON-KEY
     ```
3. Initialize Supabase database:
   - Open your Supabase project's **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
   - Sign up in the app, then promote your Principal user role in SQL Editor (or Table Editor -> `profiles`):
     ```sql
     update public.profiles set role = 'admin' where id = '<your-user-id>';
     ```
4. Start development server:
   ```bash
   npm run dev
   ```

## Deploying to Vercel via GitHub

1. Push the repository to GitHub (`.env.local`, `.next/`, and `node_modules/` are ignored via `.gitignore`).
2. Import the repository in **Vercel** (`New Project`).
3. Add **Environment Variables** in Vercel Project Settings (`Production`, `Preview`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. In Supabase **Authentication -> URL Configuration**, add your Vercel deployment URL (`https://your-app.vercel.app`) to **Site URL** and **Redirect URLs**.
5. Deploy!
