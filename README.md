# EduVista
1. `npm install`  2. Create a Supabase project, run `supabase/schema.sql`  3. Copy `.env.example` to `.env.local`
4. Sign up, then in SQL: `update profiles set role='admin' where id='<your-user-id>';`  5. `npm run dev`
Roles: admin (principal), teacher, student, parent.
