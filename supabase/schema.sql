-- Run in Supabase SQL editor
create table profiles(id uuid primary key references auth.users on delete cascade, full_name text, role text not null default 'student' check (role in ('admin','teacher','student','parent')));
create table classes(id uuid primary key default gen_random_uuid(), name text not null, zoom_link text);
create table subjects(id uuid primary key default gen_random_uuid(), class_id uuid references classes on delete cascade, name text not null);
create table teachers(id uuid primary key default gen_random_uuid(), profile_id uuid references profiles, full_name text not null, department text);
create table students(id uuid primary key default gen_random_uuid(), profile_id uuid references profiles, full_name text not null, class_id uuid references classes, parent_email text, fee_total numeric default 0, fee_paid numeric default 0);
create table timetable(id uuid primary key default gen_random_uuid(), teacher_id uuid references teachers, class_id uuid references classes, subject text, day text, start_time time);
create table attendance(id uuid primary key default gen_random_uuid(), student_id uuid references students on delete cascade, date date default current_date, status text check (status in ('present','absent','late')), unique(student_id,date));
create table assignments(id uuid primary key default gen_random_uuid(), class_id uuid references classes, title text not null, due_date date, created_by uuid references auth.users default auth.uid());
create table results(id uuid primary key default gen_random_uuid(), student_id uuid references students on delete cascade, subject text, marks numeric, total numeric default 100);
create function my_role() returns text language sql stable security definer as $$ select role from profiles where id=auth.uid() $$;
create function handle_new_user() returns trigger language plpgsql security definer as $$ begin insert into profiles(id,full_name) values(new.id,new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function handle_new_user();
do $$ declare t text; begin foreach t in array array['profiles','classes','subjects','teachers','students','timetable','attendance','assignments','results'] loop
 execute format('alter table %I enable row level security',t);
 execute format('create policy "admin all" on %I for all using (my_role()=''admin'') with check (my_role()=''admin'')',t);
 execute format('create policy "staff read" on %I for select using (auth.uid() is not null)',t);
end loop; end $$;
create policy "teacher attendance" on attendance for all using (my_role()='teacher') with check (my_role()='teacher');
create policy "teacher assignments" on assignments for all using (my_role()='teacher') with check (my_role()='teacher');
-- Make yourself principal: update profiles set role='admin' where id='<your-user-id>';
