-- ============================================================================
-- EduVista Sindh School System — FULL ALL-IN-ONE SUPABASE SETUP
-- Run this ENTIRE script once in Supabase Dashboard -> SQL Editor -> Run
-- Safe to re-run: creates/updates all 21 tables, drops zoom_link, seeds 12 teachers + schedules
-- ============================================================================
-- 1. Private schema for security-definer helpers (not exposed via Data API)
create schema if not exists private;
revoke all on schema private from public;

-- 2. Core tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'student'
    check (role in ('admin', 'teacher', 'student', 'parent')),
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  level text default 'Primary',
  bise_board text,
  bise_group text,
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null,
  department text,
  designation text,
  teacher_type text not null default 'overall'
    check (teacher_type in ('overall', 'specialized')),
  specialization text,
  cnic text,
  phone text,
  base_salary numeric(10, 2) not null default 50000 check (base_salary >= 0),
  allowances numeric(10, 2) not null default 0 check (allowances >= 0),
  deductions numeric(10, 2) not null default 0 check (deductions >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  parent_profile_id uuid references public.profiles(id) on delete set null,
  gr_number text unique,
  roll_number text,
  full_name text not null,
  father_name text,
  gender text not null default 'male' check (gender in ('male', 'female')),
  date_of_birth date,
  admission_date date default current_date,
  b_form text,
  father_cnic text,
  whatsapp_number text,
  portal_pin text not null default '1234',
  class_id uuid references public.classes(id) on delete set null,
  bise_board text,
  bise_group text,
  bise_seat_no text,
  parent_email text,
  fee_total numeric(10, 2) not null default 0 check (fee_total >= 0),
  fee_paid numeric(10, 2) not null default 0 check (fee_paid >= 0),
  status text not null default 'active' check (status in ('active', 'left')),
  created_at timestamptz not null default now()
);

create table if not exists public.timetable (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references public.teachers(id) on delete set null,
  class_id uuid not null references public.classes(id) on delete cascade,
  subject text not null,
  day text not null,
  start_time time not null
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null default current_date,
  status text not null check (status in ('present', 'absent', 'late')),
  unique (student_id, date)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null,
  due_date date,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  subject text not null,
  theory_marks numeric(10, 2) not null default 0 check (theory_marks >= 0),
  theory_total numeric(10, 2) not null default 100 check (theory_total >= 0),
  practical_marks numeric(10, 2) not null default 0 check (practical_marks >= 0),
  practical_total numeric(10, 2) not null default 0 check (practical_total >= 0),
  marks numeric(10, 2) not null check (marks >= 0),
  total numeric(10, 2) not null default 100 check (total > 0 and marks <= total)
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'results_student_subject_unique'
      and conrelid = 'public.results'::regclass
  ) then
    alter table public.results
      add constraint results_student_subject_unique unique (student_id, subject);
  end if;
end $$;

-- 3. Queries Chat, Announcements, Fee Receipts, Submissions & Role Permissions
create table if not exists public.queries (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  category text not null default 'General',
  status text not null default 'open' check (status in ('open', 'resolved')),
  author_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  author_name text not null default '',
  author_role text not null default 'student'
    check (author_role in ('admin', 'teacher', 'student', 'parent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.query_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.queries(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  sender_role text not null check (sender_role in ('admin', 'teacher', 'student', 'parent', 'bot')),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null default 'all' check (audience in ('all', 'teachers', 'students', 'parents')),
  class_id uuid references public.classes(id) on delete set null,
  author_id uuid references auth.users(id) on delete set null default auth.uid(),
  author_name text not null default 'School Office',
  created_at timestamptz not null default now()
);

create table if not exists public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  receipt_no text not null,
  method text not null default 'Bank Challan',
  reference_no text,
  note text,
  paid_at timestamptz not null default now()
);

create table if not exists public.payment_verifications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  method text not null check (method in ('JazzCash', 'Easypaisa', 'Raast', 'Bank Transfer')),
  reference_no text not null,
  sender_account text,
  note text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  submitted_at timestamptz not null default now()
);

create table if not exists public.alert_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete set null,
  recipient_name text not null,
  phone text not null,
  channel text not null default 'whatsapp' check (channel in ('whatsapp', 'sms')),
  alert_type text not null,
  language text not null default 'en' check (language in ('en', 'ur', 'sd')),
  message text not null,
  status text not null default 'sent',
  created_at timestamptz not null default now()
);

create table if not exists public.staff_attendance (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  date date not null default current_date,
  status text not null check (status in ('present', 'absent', 'late', 'leave')),
  unique (teacher_id, date)
);

create table if not exists public.staff_payroll (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  month text not null,
  base_salary numeric(10, 2) not null default 0 check (base_salary >= 0),
  allowances numeric(10, 2) not null default 0 check (allowances >= 0),
  deductions numeric(10, 2) not null default 0 check (deductions >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid')),
  paid_at timestamptz,
  unique (teacher_id, month)
);

create table if not exists public.exam_schedule (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  subject text not null,
  exam_name text not null default 'Winter Mid-Term 2026',
  exam_date date not null,
  start_time time not null default '09:00',
  room text not null default 'Hall A',
  total_marks numeric(10, 2) not null default 100 check (total_marks > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  submission_url text,
  note text,
  grade text,
  submitted_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

create table if not exists public.role_permissions (
  role text primary key check (role in ('admin', 'teacher', 'student', 'parent')),
  grants jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.permission_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor text not null default 'Admin',
  detail text not null,
  created_at timestamptz not null default now()
);

-- Upgrade columns safely if tables existed from an earlier run
alter table public.classes
  drop column if exists zoom_link;
alter table public.classes
  add column if not exists level text default 'Primary';
alter table public.classes
  add column if not exists bise_board text;
alter table public.classes
  add column if not exists bise_group text;
alter table public.teachers
  add column if not exists designation text;
alter table public.teachers
  add column if not exists teacher_type text not null default 'overall';
alter table public.teachers
  add column if not exists specialization text;
alter table public.teachers
  add column if not exists cnic text;
alter table public.teachers
  add column if not exists phone text;
alter table public.teachers
  add column if not exists base_salary numeric(10, 2) not null default 50000;
alter table public.teachers
  add column if not exists allowances numeric(10, 2) not null default 0;
alter table public.teachers
  add column if not exists deductions numeric(10, 2) not null default 0;
alter table public.results
  add column if not exists theory_marks numeric(10, 2) not null default 0;
alter table public.results
  add column if not exists theory_total numeric(10, 2) not null default 100;
alter table public.results
  add column if not exists practical_marks numeric(10, 2) not null default 0;
alter table public.results
  add column if not exists practical_total numeric(10, 2) not null default 0;
alter table public.fee_payments
  add column if not exists method text not null default 'Bank Challan';
alter table public.fee_payments
  add column if not exists reference_no text;
alter table public.students
  add column if not exists parent_profile_id uuid references public.profiles(id) on delete set null;
alter table public.students
  add column if not exists gr_number text;
alter table public.students
  add column if not exists roll_number text;
alter table public.students
  add column if not exists father_name text;
alter table public.students
  add column if not exists gender text not null default 'male';
alter table public.students
  add column if not exists date_of_birth date;
alter table public.students
  add column if not exists admission_date date;
alter table public.students
  add column if not exists b_form text;
alter table public.students
  add column if not exists father_cnic text;
alter table public.students
  add column if not exists whatsapp_number text;
alter table public.students
  add column if not exists portal_pin text not null default '1234';
alter table public.students
  add column if not exists bise_board text;
alter table public.students
  add column if not exists bise_group text;
alter table public.students
  add column if not exists bise_seat_no text;
alter table public.students
  add column if not exists status text not null default 'active';
alter table public.queries
  add column if not exists author_name text not null default '';
alter table public.queries
  add column if not exists author_role text not null default 'student';

-- 4. Foreign-key & RLS lookup indexes
create index if not exists subjects_class_id_idx on public.subjects (class_id);
create index if not exists teachers_profile_id_idx on public.teachers (profile_id);
create index if not exists students_profile_id_idx on public.students (profile_id);
create index if not exists students_parent_profile_id_idx on public.students (parent_profile_id);
create index if not exists students_class_id_idx on public.students (class_id);
create index if not exists students_gr_number_idx on public.students (gr_number);
create index if not exists timetable_teacher_id_idx on public.timetable (teacher_id);
create index if not exists timetable_class_id_idx on public.timetable (class_id);
create index if not exists assignments_class_id_idx on public.assignments (class_id);
create index if not exists assignments_created_by_idx on public.assignments (created_by);
create index if not exists results_student_id_idx on public.results (student_id);
create index if not exists queries_author_id_idx on public.queries (author_id);
create index if not exists query_messages_thread_id_idx on public.query_messages (thread_id);
create index if not exists announcements_class_id_idx on public.announcements (class_id);
create index if not exists announcements_author_id_idx on public.announcements (author_id);
create index if not exists fee_payments_student_id_idx on public.fee_payments (student_id);
create index if not exists payment_verifications_student_id_idx on public.payment_verifications (student_id);
create index if not exists alert_logs_student_id_idx on public.alert_logs (student_id);
create index if not exists staff_attendance_teacher_id_idx on public.staff_attendance (teacher_id);
create index if not exists staff_payroll_teacher_id_idx on public.staff_payroll (teacher_id);
create index if not exists exam_schedule_class_id_idx on public.exam_schedule (class_id);
create index if not exists assignment_submissions_student_id_idx on public.assignment_submissions (student_id);

-- 5. Security-definer helper functions (pinned search_path)
create or replace function private.my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.profiles
  where id = (select auth.uid());
$$;

grant usage on schema private to authenticated;
revoke all on function private.my_role() from public, anon;
grant execute on function private.my_role() to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if requested_role not in ('admin', 'teacher', 'student', 'parent') then
    requested_role := 'student';
  end if;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), ''),
    requested_role
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_signup on auth.users;
create trigger on_signup
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. Explicit Data API grants (lock out anon; grant least privilege to authenticated)
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on
  public.profiles,
  public.classes,
  public.subjects,
  public.teachers,
  public.students,
  public.timetable,
  public.attendance,
  public.assignments,
  public.results,
  public.queries,
  public.query_messages,
  public.announcements,
  public.fee_payments,
  public.payment_verifications,
  public.alert_logs,
  public.staff_attendance,
  public.staff_payroll,
  public.exam_schedule,
  public.assignment_submissions,
  public.role_permissions,
  public.permission_audit_logs
to authenticated;

-- Prevent non-admin users from escalating their own role
revoke update (role) on public.profiles from authenticated;

-- 7. Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.subjects enable row level security;
alter table public.teachers enable row level security;
alter table public.students enable row level security;
alter table public.timetable enable row level security;
alter table public.attendance enable row level security;
alter table public.assignments enable row level security;
alter table public.results enable row level security;
alter table public.queries enable row level security;
alter table public.query_messages enable row level security;
alter table public.announcements enable row level security;
alter table public.fee_payments enable row level security;
alter table public.payment_verifications enable row level security;
alter table public.alert_logs enable row level security;
alter table public.staff_attendance enable row level security;
alter table public.staff_payroll enable row level security;
alter table public.exam_schedule enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.permission_audit_logs enable row level security;

-- 8. Admin full-access policies across all tables
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'classes', 'subjects', 'teachers', 'students',
    'timetable', 'attendance', 'assignments', 'results',
    'queries', 'query_messages', 'announcements', 'fee_payments',
    'payment_verifications', 'alert_logs', 'staff_attendance', 'staff_payroll', 'exam_schedule',
    'assignment_submissions', 'role_permissions', 'permission_audit_logs'
  ] loop
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format(
      'create policy "admin all" on public.%I for all to authenticated using ((select private.my_role()) = ''admin'') with check ((select private.my_role()) = ''admin'')',
      t
    );
  end loop;
end $$;

-- 9. Scoped policies per table & role

-- profiles: users only read their own profile
drop policy if exists "profiles self select" on public.profiles;
create policy "profiles self select"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

-- students: teachers read roster; students & parents only read linked record(s)
drop policy if exists "students teacher select" on public.students;
create policy "students teacher select"
  on public.students for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "students self or parent select" on public.students;
create policy "students self or parent select"
  on public.students for select to authenticated
  using (
    profile_id = (select auth.uid())
    or parent_profile_id = (select auth.uid())
  );

-- classes: teachers read all; students & parents read only their enrolled class
drop policy if exists "classes teacher select" on public.classes;
create policy "classes teacher select"
  on public.classes for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "classes student or parent select" on public.classes;
create policy "classes student or parent select"
  on public.classes for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.class_id = classes.id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- subjects: teachers read all; students & parents read enrolled class subjects
drop policy if exists "subjects teacher select" on public.subjects;
create policy "subjects teacher select"
  on public.subjects for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "subjects student or parent select" on public.subjects;
create policy "subjects student or parent select"
  on public.subjects for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.class_id = subjects.class_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- teachers: teachers read all; students & parents read teachers in their class timetable
drop policy if exists "teachers staff select" on public.teachers;
create policy "teachers staff select"
  on public.teachers for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "teachers class select" on public.teachers;
create policy "teachers class select"
  on public.teachers for select to authenticated
  using (
    exists (
      select 1
      from public.timetable tt
      join public.students s on s.class_id = tt.class_id
      where tt.teacher_id = teachers.id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- timetable: teachers read all; students & parents read their class timetable
drop policy if exists "timetable teacher select" on public.timetable;
create policy "timetable teacher select"
  on public.timetable for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "timetable student or parent select" on public.timetable;
create policy "timetable student or parent select"
  on public.timetable for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.class_id = timetable.class_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- attendance: teachers select/insert/update; students & parents read their own
drop policy if exists "attendance teacher select" on public.attendance;
create policy "attendance teacher select"
  on public.attendance for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "attendance teacher insert" on public.attendance;
create policy "attendance teacher insert"
  on public.attendance for insert to authenticated
  with check ((select private.my_role()) = 'teacher');

drop policy if exists "attendance teacher update" on public.attendance;
create policy "attendance teacher update"
  on public.attendance for update to authenticated
  using ((select private.my_role()) = 'teacher')
  with check ((select private.my_role()) = 'teacher');

drop policy if exists "attendance student or parent select" on public.attendance;
create policy "attendance student or parent select"
  on public.attendance for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = attendance.student_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- assignments: teachers select/insert & update/delete own; students & parents read class assignments
drop policy if exists "assignments teacher select" on public.assignments;
create policy "assignments teacher select"
  on public.assignments for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "assignments teacher insert" on public.assignments;
create policy "assignments teacher insert"
  on public.assignments for insert to authenticated
  with check (
    (select private.my_role()) = 'teacher'
    and created_by = (select auth.uid())
  );

drop policy if exists "assignments teacher update own" on public.assignments;
create policy "assignments teacher update own"
  on public.assignments for update to authenticated
  using ((select private.my_role()) = 'teacher' and created_by = (select auth.uid()))
  with check ((select private.my_role()) = 'teacher' and created_by = (select auth.uid()));

drop policy if exists "assignments teacher delete own" on public.assignments;
create policy "assignments teacher delete own"
  on public.assignments for delete to authenticated
  using ((select private.my_role()) = 'teacher' and created_by = (select auth.uid()));

drop policy if exists "assignments student or parent select" on public.assignments;
create policy "assignments student or parent select"
  on public.assignments for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.class_id = assignments.class_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- results: teachers select/insert/update; students & parents read their own
drop policy if exists "results teacher select" on public.results;
create policy "results teacher select"
  on public.results for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "results teacher insert" on public.results;
create policy "results teacher insert"
  on public.results for insert to authenticated
  with check ((select private.my_role()) = 'teacher');

drop policy if exists "results teacher update" on public.results;
create policy "results teacher update"
  on public.results for update to authenticated
  using ((select private.my_role()) = 'teacher')
  with check ((select private.my_role()) = 'teacher');

drop policy if exists "results student or parent select" on public.results;
create policy "results student or parent select"
  on public.results for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = results.student_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- queries: staff see/update all; owners see/create/update/delete their own threads
drop policy if exists "queries staff select" on public.queries;
create policy "queries staff select"
  on public.queries for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "queries staff update" on public.queries;
create policy "queries staff update"
  on public.queries for update to authenticated
  using ((select private.my_role()) = 'teacher')
  with check ((select private.my_role()) = 'teacher');

drop policy if exists "queries owner select" on public.queries;
create policy "queries owner select"
  on public.queries for select to authenticated
  using (author_id = (select auth.uid()));

drop policy if exists "queries owner insert" on public.queries;
create policy "queries owner insert"
  on public.queries for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and author_role = (select private.my_role())
  );

drop policy if exists "queries owner update" on public.queries;
create policy "queries owner update"
  on public.queries for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()) and author_role = (select private.my_role()));

drop policy if exists "queries owner delete" on public.queries;
create policy "queries owner delete"
  on public.queries for delete to authenticated
  using (author_id = (select auth.uid()));

-- query_messages: accessible to thread owner or teachers/admins; bot replies allowed server-side
drop policy if exists "query_messages select" on public.query_messages;
create policy "query_messages select"
  on public.query_messages for select to authenticated
  using (
    (select private.my_role()) = 'teacher'
    or exists (
      select 1 from public.queries q
      where q.id = query_messages.thread_id
        and q.author_id = (select auth.uid())
    )
  );

drop policy if exists "query_messages insert" on public.query_messages;
create policy "query_messages insert"
  on public.query_messages for insert to authenticated
  with check (
    (
      (select private.my_role()) = 'teacher'
      or exists (
        select 1 from public.queries q
        where q.id = query_messages.thread_id
          and q.author_id = (select auth.uid())
      )
    )
    and (
      (sender_id = (select auth.uid()) and sender_role = (select private.my_role()))
      or (sender_id is null and sender_role = 'bot')
    )
  );

-- announcements: teachers read/insert & delete own; students & parents read matching notices
drop policy if exists "announcements teacher select" on public.announcements;
create policy "announcements teacher select"
  on public.announcements for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "announcements teacher insert" on public.announcements;
create policy "announcements teacher insert"
  on public.announcements for insert to authenticated
  with check (
    (select private.my_role()) = 'teacher'
    and author_id = (select auth.uid())
  );

drop policy if exists "announcements teacher delete own" on public.announcements;
create policy "announcements teacher delete own"
  on public.announcements for delete to authenticated
  using ((select private.my_role()) = 'teacher' and author_id = (select auth.uid()));

drop policy if exists "announcements student or parent select" on public.announcements;
create policy "announcements student or parent select"
  on public.announcements for select to authenticated
  using (
    audience in ('all', (select private.my_role()) || 's')
    and (
      class_id is null
      or exists (
        select 1 from public.students s
        where s.class_id = announcements.class_id
          and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
      )
    )
  );

-- fee_payments: students & parents read their own payment receipts
drop policy if exists "fee_payments student or parent select" on public.fee_payments;
create policy "fee_payments student or parent select"
  on public.fee_payments for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = fee_payments.student_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- payment_verifications: students/parents can view & submit their own payment proofs
drop policy if exists "payment_verifications student or parent select" on public.payment_verifications;
create policy "payment_verifications student or parent select"
  on public.payment_verifications for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = payment_verifications.student_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

drop policy if exists "payment_verifications student or parent insert" on public.payment_verifications;
create policy "payment_verifications student or parent insert"
  on public.payment_verifications for insert to authenticated
  with check (
    exists (
      select 1 from public.students s
      where s.id = payment_verifications.student_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- alert_logs: teachers can view/insert alert logs
drop policy if exists "alert_logs teacher select" on public.alert_logs;
create policy "alert_logs teacher select"
  on public.alert_logs for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "alert_logs teacher insert" on public.alert_logs;
create policy "alert_logs teacher insert"
  on public.alert_logs for insert to authenticated
  with check ((select private.my_role()) = 'teacher');

-- staff_attendance & staff_payroll: teachers can read their own records
drop policy if exists "staff_attendance self select" on public.staff_attendance;
create policy "staff_attendance self select"
  on public.staff_attendance for select to authenticated
  using (
    exists (
      select 1 from public.teachers t
      where t.id = staff_attendance.teacher_id
        and t.profile_id = (select auth.uid())
    )
  );

drop policy if exists "staff_payroll self select" on public.staff_payroll;
create policy "staff_payroll self select"
  on public.staff_payroll for select to authenticated
  using (
    exists (
      select 1 from public.teachers t
      where t.id = staff_payroll.teacher_id
        and t.profile_id = (select auth.uid())
    )
  );

-- exam_schedule: teachers manage exam schedule; students & parents read their class exam schedule
drop policy if exists "exam_schedule teacher all" on public.exam_schedule;
create policy "exam_schedule teacher all"
  on public.exam_schedule for all to authenticated
  using ((select private.my_role()) = 'teacher')
  with check ((select private.my_role()) = 'teacher');

drop policy if exists "exam_schedule student or parent select" on public.exam_schedule;
create policy "exam_schedule student or parent select"
  on public.exam_schedule for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.class_id = exam_schedule.class_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

-- assignment_submissions: teachers read & grade; students submit/update their own
drop policy if exists "submissions teacher select" on public.assignment_submissions;
create policy "submissions teacher select"
  on public.assignment_submissions for select to authenticated
  using ((select private.my_role()) = 'teacher');

drop policy if exists "submissions teacher update" on public.assignment_submissions;
create policy "submissions teacher update"
  on public.assignment_submissions for update to authenticated
  using ((select private.my_role()) = 'teacher')
  with check ((select private.my_role()) = 'teacher');

drop policy if exists "submissions student select" on public.assignment_submissions;
create policy "submissions student select"
  on public.assignment_submissions for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = assignment_submissions.student_id
        and (s.profile_id = (select auth.uid()) or s.parent_profile_id = (select auth.uid()))
    )
  );

drop policy if exists "submissions student insert" on public.assignment_submissions;
create policy "submissions student insert"
  on public.assignment_submissions for insert to authenticated
  with check (
    exists (
      select 1 from public.students s
      where s.id = assignment_submissions.student_id
        and s.profile_id = (select auth.uid())
    )
  );

drop policy if exists "submissions student update" on public.assignment_submissions;
create policy "submissions student update"
  on public.assignment_submissions for update to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = assignment_submissions.student_id
        and s.profile_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.students s
      where s.id = assignment_submissions.student_id
        and s.profile_id = (select auth.uid())
    )
  );

-- 10. Enable Supabase Realtime on Queries Chat tables
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'queries'
    ) then
      alter publication supabase_realtime add table public.queries;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'query_messages'
    ) then
      alter publication supabase_realtime add table public.query_messages;
    end if;
  end if;
end $$;

-- ============================================================================
-- PART 2: Table Editor Seed Data (Safe to re-run)
-- ============================================================================

-- 1. Classes (No Zoom links — On-Campus Classrooms & BISE Streams)
insert into public.classes (id, name, level, bise_board, bise_group)
values
  ('10000000-0000-4000-8000-000000000001', 'Grade 5', 'Primary', null, null),
  ('10000000-0000-4000-8000-000000000002', 'Grade 6', 'Middle', null, null),
  ('10000000-0000-4000-8000-000000000003', 'Grade 7', 'Middle', null, null),
  ('10000000-0000-4000-8000-000000000004', 'Grade 8', 'Middle', null, null),
  ('10000000-0000-4000-8000-000000000005', 'Grade 9 (Matric)', 'Matric', 'Karachi', 'Science (Biology)'),
  ('10000000-0000-4000-8000-000000000006', 'Grade 10 (Matric)', 'Matric', 'Hyderabad', 'Computer Science'),
  ('10000000-0000-4000-8000-000000000007', 'Grade 11 (Inter)', 'Inter', 'Sukkur', 'Pre-Engineering'),
  ('10000000-0000-4000-8000-000000000008', 'Grade 12 (Inter)', 'Inter', 'Larkana', 'Pre-Medical')
on conflict (id) do nothing;

-- 2. Subjects
insert into public.subjects (id, class_id, name)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Mathematics'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Science'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'English'),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', 'Sindhi'),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000005', 'Physics'),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000005', 'Chemistry'),
  ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000005', 'Biology'),
  ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000006', 'Computer Science')
on conflict (id) do nothing;

-- 3. Dummy Teacher Profiles (5 Overall / Homeroom Teachers + 7 Specialized Faculty)
insert into public.teachers (
  id, full_name, department, designation, teacher_type, specialization,
  cnic, phone, base_salary, allowances, deductions
)
values
  ('30000000-0000-4000-8000-000000000001', 'Sarah Ahmed', 'Primary Wing (Overall)', 'Senior Class Teacher', 'overall', 'Grade 5 Homeroom · General Math & English', '42101-2345678-2', '03002114455', 65000, 8000, 2000),
  ('30000000-0000-4000-8000-000000000002', 'Usman Tariq', 'Science & Physics', 'Physics Specialist', 'specialized', 'BISE Physics & Practical Lab (Grades 9-12)', '41304-3456789-1', '03013344556', 62000, 7000, 1500),
  ('30000000-0000-4000-8000-000000000003', 'Ayesha Siddiqui', 'English Literature', 'English Specialist', 'specialized', 'Academic Writing, Grammar & BISE English', '42201-4567890-4', '03214455667', 58000, 6000, 1000),
  ('30000000-0000-4000-8000-000000000004', 'Hamza Raza', 'Computer Science', 'IT & Coding Specialist', 'specialized', 'Programming, Networking & Practical IT Lab', '45504-5678901-3', '03335566778', 60000, 7500, 1500),
  ('30000000-0000-4000-8000-000000000005', 'Fatima Noor', 'Chemistry', 'Chemistry Specialist', 'specialized', 'Organic Chemistry & Titration Lab (Matric/Inter)', '43203-6789012-6', '03456677889', 59000, 6500, 1200),
  ('30000000-0000-4000-8000-000000000006', 'Bilal Qureshi', 'Middle Wing (Overall)', 'Class Teacher (Grade 7)', 'overall', 'Grade 7 Homeroom · Pakistan Studies & General Science', '44103-7890123-5', '03127788990', 52000, 5000, 1000),
  ('30000000-0000-4000-8000-000000000007', 'Kamran Siddiq', 'Biology', 'Biology Specialist', 'specialized', 'Pre-Medical Biology & Microscope Lab', '45402-8901234-7', '03028899001', 61000, 7000, 1500),
  ('30000000-0000-4000-8000-000000000008', 'Nadia Rehman', 'Primary & Languages', 'Class Teacher (Grade 6)', 'overall', 'Grade 6 Homeroom · Sindhi, Urdu & Islamiat', '41201-9012345-8', '03349900112', 54000, 5000, 1000),
  ('30000000-0000-4000-8000-000000000009', 'Tariq Mehmood', 'Physical Education & Arts', 'PTI & Sports Specialist', 'specialized', 'Athletics, PT Drill & Co-Curricular Coaching', '42301-1122334-9', '03051122334', 48000, 4000, 800),
  ('30000000-0000-4000-8000-000000000010', 'Zainab Memon', 'Primary Wing (Overall)', 'General Subjects Teacher', 'overall', 'Primary All-Subjects · Reading, Art & Ethics', '41302-4455667-2', '03034455667', 50000, 4500, 1000),
  ('30000000-0000-4000-8000-000000000011', 'Sajid Ali Soomro', 'Middle Wing (Overall)', 'Class Teacher (Grade 8)', 'overall', 'Grade 8 Homeroom · General Math & Social Studies', '45203-7788990-1', '03067788990', 56000, 5500, 1200),
  ('30000000-0000-4000-8000-000000000012', 'Farhan Shaikh', 'Higher Mathematics', 'Senior Math Specialist', 'specialized', 'BISE Pre-Engineering Calculus & Algebra (Grades 9-12)', '42101-8899001-3', '03228899001', 68000, 8500, 2000)
on conflict (id) do update set
  full_name = excluded.full_name,
  department = excluded.department,
  designation = excluded.designation,
  teacher_type = excluded.teacher_type,
  specialization = excluded.specialization,
  cnic = excluded.cnic,
  phone = excluded.phone,
  base_salary = excluded.base_salary,
  allowances = excluded.allowances,
  deductions = excluded.deductions;

-- 4. Students (GR Register)
insert into public.students (
  id, gr_number, roll_number, full_name, father_name, gender, date_of_birth, admission_date,
  b_form, father_cnic, whatsapp_number, portal_pin, class_id, bise_board, bise_group, bise_seat_no,
  parent_email, fee_total, fee_paid, status
)
values
  ('40000000-0000-4000-8000-000000000001', 'GR-1001', '05-01', 'Amina Khan', 'Tariq Khan', 'female', '2015-05-14', '2021-04-01', '42201-1122334-2', '42201-5566778-1', '03001234567', '1234', '10000000-0000-4000-8000-000000000001', null, null, null, 'amina.parent@eduvista.local', 25000, 20000, 'active'),
  ('40000000-0000-4000-8000-000000000002', 'GR-1002', '05-02', 'Bilal Raza', 'Saleem Raza', 'male', '2015-08-22', '2021-04-05', '42201-2233445-3', '42201-6677889-3', '03002345678', '1234', '10000000-0000-4000-8000-000000000001', null, null, null, 'parent@eduvista.local', 25000, 25000, 'active'),
  ('40000000-0000-4000-8000-000000000003', 'GR-1009', '09-01', 'Mariam Tariq', 'Tariq Talpur', 'female', '2011-04-09', '2017-04-01', '44103-9900112-4', '44103-4455667-5', '03349012345', '1234', '10000000-0000-4000-8000-000000000005', 'Karachi', 'Science (Biology)', 'KHI-90412', 'mariam.parent@eduvista.local', 30000, 30000, 'active'),
  ('40000000-0000-4000-8000-000000000004', 'GR-1010', '09-02', 'Arsalan Yousaf', 'Yousaf Shaikh', 'male', '2011-07-19', '2017-04-04', '41201-1011121-9', '41201-5566778-9', '03050123456', '1234', '10000000-0000-4000-8000-000000000005', 'Hyderabad', 'Computer Science', 'HYD-90845', 'arsalan.parent@eduvista.local', 30000, 15000, 'active'),
  ('40000000-0000-4000-8000-000000000005', 'GR-1011', '10-01', 'Zainab Ali', 'Zulfiqar Ali', 'female', '2010-12-03', '2016-04-01', '42201-2122232-8', '42201-6677889-7', '03005544332', '1234', '10000000-0000-4000-8000-000000000006', 'Sukkur', 'Computer Science', 'SUK-10218', 'zainab.parent@eduvista.local', 32000, 32000, 'active')
on conflict (id) do nothing;

-- 5. Timetable (Weekly Schedules for ALL 12 Overall & Specialized Teachers, Mon-Sat)
insert into public.timetable (id, teacher_id, class_id, subject, day, start_time)
values
  -- Monday
  ('50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Morning Homeroom & Mathematics', 'Mon', '08:00'),
  ('50000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000002', 'Grade 6 Homeroom & Sindhi', 'Mon', '08:30'),
  ('50000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000001', 'Foundational Reading & Ethics', 'Mon', '09:30'),
  ('50000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005', 'Physics Mechanics (BISE)', 'Mon', '10:30'),
  ('50000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000007', 'Higher Calculus & Vectors', 'Mon', '11:30'),
  -- Tuesday
  ('50000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000003', 'Grade 7 Homeroom & General Science', 'Tue', '08:00'),
  ('50000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000004', 'Grade 8 Homeroom & Algebra', 'Tue', '08:30'),
  ('50000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000006', 'Computer Science & Coding Lab', 'Tue', '09:30'),
  ('50000000-0000-4000-8000-000000000009', '30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000008', 'Pre-Medical Biology Lab', 'Tue', '10:30'),
  ('50000000-0000-4000-8000-000000000010', '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005', 'English Grammar & Composition', 'Tue', '12:00'),
  -- Wednesday
  ('50000000-0000-4000-8000-000000000011', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Primary Arithmetic & Problem Solving', 'Wed', '08:30'),
  ('50000000-0000-4000-8000-000000000012', '30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000006', 'Chemistry & Titration Lab', 'Wed', '09:30'),
  ('50000000-0000-4000-8000-000000000013', '30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000005', 'Cell Biology & Practicals', 'Wed', '10:30'),
  ('50000000-0000-4000-8000-000000000014', '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004', 'English Literature & Essay Lab', 'Wed', '11:30'),
  ('50000000-0000-4000-8000-000000000015', '30000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000002', 'General Arts & Creative Writing', 'Wed', '12:30'),
  -- Thursday
  ('50000000-0000-4000-8000-000000000016', '30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000003', 'Pakistan Studies & Civics', 'Thu', '08:30'),
  ('50000000-0000-4000-8000-000000000017', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000007', 'Physics Optics & Practical Lab', 'Thu', '09:30'),
  ('50000000-0000-4000-8000-000000000018', '30000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000005', 'Matric Trigonometry & Geometry', 'Thu', '10:30'),
  ('50000000-0000-4000-8000-000000000019', '30000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000004', 'Middle Social Studies & Map Skills', 'Thu', '11:30'),
  ('50000000-0000-4000-8000-000000000020', '30000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000003', 'Physical Training & Athletics', 'Thu', '12:30'),
  -- Friday
  ('50000000-0000-4000-8000-000000000021', '30000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', 'Sindhi & Islamiat Morning Circle', 'Fri', '08:00'),
  ('50000000-0000-4000-8000-000000000022', '30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000008', 'Organic Chemistry (Inter)', 'Fri', '09:00'),
  ('50000000-0000-4000-8000-000000000023', '30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'Python & IT Lab Practical', 'Fri', '10:00'),
  ('50000000-0000-4000-8000-000000000024', '30000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000006', 'BISE Mathematics Mock Review', 'Fri', '11:00'),
  ('50000000-0000-4000-8000-000000000025', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Weekly Homeroom Assessment', 'Fri', '12:00'),
  -- Saturday
  ('50000000-0000-4000-8000-000000000026', '30000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000001', 'Primary Storytelling & Art Workshop', 'Sat', '08:30'),
  ('50000000-0000-4000-8000-000000000027', '30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000006', 'Computer Science Practical Revision', 'Sat', '09:30'),
  ('50000000-0000-4000-8000-000000000028', '30000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000002', 'Inter-House Sports & PT Drill', 'Sat', '10:30'),
  ('50000000-0000-4000-8000-000000000029', '30000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000004', 'Grade 8 Weekly Quiz & Mentoring', 'Sat', '11:30'),
  ('50000000-0000-4000-8000-000000000030', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005', 'BISE Physics Practical Coaching', 'Sat', '12:15')
on conflict (id) do update set
  teacher_id = excluded.teacher_id,
  class_id = excluded.class_id,
  subject = excluded.subject,
  day = excluded.day,
  start_time = excluded.start_time;

-- 6. Exam Schedule
insert into public.exam_schedule (id, class_id, subject, exam_name, exam_date, start_time, room, total_marks)
values
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Mathematics', 'Winter Mid-Term 2026', '2026-12-16', '09:00', 'Hall A', 100),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005', 'Physics', 'BISE Pre-Board 2026', '2026-12-18', '09:00', 'Science Block', 100),
  ('60000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000006', 'Computer Science', 'BISE Pre-Board 2026', '2026-12-19', '09:00', 'IT Lab 1', 100)
on conflict (id) do nothing;

-- 7. Student Results (Theory + Practical)
insert into public.results (student_id, subject, theory_marks, theory_total, practical_marks, practical_total, marks, total)
values
  ('40000000-0000-4000-8000-000000000001', 'Mathematics', 94, 100, 0, 0, 94, 100),
  ('40000000-0000-4000-8000-000000000001', 'Science', 89, 100, 0, 0, 89, 100),
  ('40000000-0000-4000-8000-000000000003', 'Physics', 75, 85, 14, 15, 89, 100),
  ('40000000-0000-4000-8000-000000000005', 'Computer Science', 70, 75, 23, 25, 93, 100)
on conflict (student_id, subject) do nothing;

-- 8. Attendance
insert into public.attendance (student_id, date, status)
values
  ('40000000-0000-4000-8000-000000000001', '2026-12-14', 'present'),
  ('40000000-0000-4000-8000-000000000002', '2026-12-14', 'present'),
  ('40000000-0000-4000-8000-000000000003', '2026-12-14', 'present'),
  ('40000000-0000-4000-8000-000000000004', '2026-12-14', 'absent'),
  ('40000000-0000-4000-8000-000000000005', '2026-12-14', 'present')
on conflict (student_id, date) do nothing;

-- 9. Fee Payments & Local Payment Verifications
insert into public.fee_payments (id, student_id, amount, receipt_no, method, reference_no, note)
values
  ('70000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 20000, 'EV-2026-1001', 'JazzCash', 'JC-44291038', 'Term 2 Tuition'),
  ('70000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000002', 25000, 'EV-2026-1015', 'Raast', 'RST-7781920', 'Full Term 2 Fee')
on conflict (id) do nothing;

insert into public.payment_verifications (id, student_id, amount, method, reference_no, sender_account, note, status)
values
  ('71000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 5000, 'JazzCash', 'TID-884920112', '0300-1234567', 'Remaining balance', 'pending')
on conflict (id) do nothing;

-- 10. Announcements, Staff Attendance, Staff Payroll & Role Permissions
insert into public.announcements (id, title, body, audience, author_name)
values
  ('80000000-0000-4000-8000-000000000001', 'Winter Term & Sindh BISE Pre-Board Schedule', 'Mid-term & BISE Pre-Board assessments begin Dec 16. Please review date sheets and clear Term 2 challans.', 'all', 'Principal Office'),
  ('80000000-0000-4000-8000-000000000002', 'Parent-Teacher Meeting (PTM) This Friday', 'Individual progress reviews run 2:00 PM - 4:30 PM on campus in homeroom classrooms.', 'parents', 'Principal Office')
on conflict (id) do update set
  title = excluded.title,
  body = excluded.body;

insert into public.staff_attendance (teacher_id, date, status)
values
  ('30000000-0000-4000-8000-000000000001', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000002', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000003', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000004', '2026-12-14', 'late'),
  ('30000000-0000-4000-8000-000000000005', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000006', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000007', '2026-12-14', 'leave'),
  ('30000000-0000-4000-8000-000000000008', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000009', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000010', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000011', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000012', '2026-12-14', 'present')
on conflict (teacher_id, date) do nothing;

insert into public.staff_payroll (teacher_id, month, base_salary, allowances, deductions, status)
values
  ('30000000-0000-4000-8000-000000000001', 'December 2026', 65000, 8000, 2000, 'paid'),
  ('30000000-0000-4000-8000-000000000002', 'December 2026', 62000, 7000, 1500, 'paid'),
  ('30000000-0000-4000-8000-000000000003', 'December 2026', 58000, 6000, 1000, 'paid'),
  ('30000000-0000-4000-8000-000000000004', 'December 2026', 60000, 7500, 1500, 'pending'),
  ('30000000-0000-4000-8000-000000000005', 'December 2026', 59000, 6500, 1200, 'pending'),
  ('30000000-0000-4000-8000-000000000006', 'December 2026', 52000, 5000, 1000, 'paid'),
  ('30000000-0000-4000-8000-000000000007', 'December 2026', 61000, 7000, 1500, 'pending'),
  ('30000000-0000-4000-8000-000000000008', 'December 2026', 54000, 5000, 1000, 'paid'),
  ('30000000-0000-4000-8000-000000000009', 'December 2026', 48000, 4000, 800, 'pending'),
  ('30000000-0000-4000-8000-000000000010', 'December 2026', 50000, 4500, 1000, 'paid'),
  ('30000000-0000-4000-8000-000000000011', 'December 2026', 56000, 5500, 1200, 'paid'),
  ('30000000-0000-4000-8000-000000000012', 'December 2026', 68000, 8500, 2000, 'paid')
on conflict (teacher_id, month) do nothing;

insert into public.role_permissions (role, grants)
values
  ('admin', '{"users.view": true, "users.add": true, "users.remove": true, "classes.view": true, "classes.edit": true, "classes.timetable": true, "students.view": true, "students.enroll": true, "students.fees": true, "academics.attendance": true, "academics.assignments": true, "academics.results": true}'::jsonb),
  ('teacher', '{"users.view": true, "users.add": false, "users.remove": false, "classes.view": true, "classes.edit": false, "classes.timetable": true, "students.view": true, "students.enroll": false, "students.fees": false, "academics.attendance": true, "academics.assignments": true, "academics.results": true}'::jsonb),
  ('student', '{"users.view": false, "users.add": false, "users.remove": false, "classes.view": true, "classes.edit": false, "classes.timetable": false, "students.view": false, "students.enroll": false, "students.fees": false, "academics.attendance": false, "academics.assignments": false, "academics.results": true}'::jsonb),
  ('parent', '{"users.view": false, "users.add": false, "users.remove": false, "classes.view": true, "classes.edit": false, "classes.timetable": false, "students.view": false, "students.enroll": false, "students.fees": false, "academics.attendance": false, "academics.assignments": false, "academics.results": true}'::jsonb)
on conflict (role) do nothing;

-- Cleanly migrate old 'classes.zoom' key if role_permissions was already seeded earlier
update public.role_permissions
set grants = (grants - 'classes.zoom') || jsonb_build_object('classes.timetable', coalesce((grants->>'classes.zoom')::boolean, role in ('admin', 'teacher')))
where grants ? 'classes.zoom';

-- ============================================================================
-- PART 3: Verification — Check All Created Tables & Row Counts
-- ============================================================================
select 'classes' as tbl, count(*) as rows from public.classes
union all select 'subjects', count(*) from public.subjects
union all select 'teachers', count(*) from public.teachers
union all select 'students', count(*) from public.students
union all select 'timetable', count(*) from public.timetable
union all select 'exam_schedule', count(*) from public.exam_schedule
union all select 'results', count(*) from public.results
union all select 'attendance', count(*) from public.attendance
union all select 'fee_payments', count(*) from public.fee_payments
union all select 'payment_verifications', count(*) from public.payment_verifications
union all select 'announcements', count(*) from public.announcements
union all select 'staff_attendance', count(*) from public.staff_attendance
union all select 'staff_payroll', count(*) from public.staff_payroll
union all select 'role_permissions', count(*) from public.role_permissions
order by tbl;