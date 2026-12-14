-- ============================================================================
-- EduVista Sindh School System — Table Editor Seed Script
-- Run AFTER supabase/schema.sql in Supabase SQL Editor to populate Table Editor
-- Safe to re-run (uses ON CONFLICT DO NOTHING)
-- ============================================================================

-- 1. Classes
insert into public.classes (id, name, level, bise_board, bise_group, zoom_link)
values
  ('10000000-0000-4000-8000-000000000001', 'Grade 5', 'Primary', null, null, 'https://zoom.us/j/123456789'),
  ('10000000-0000-4000-8000-000000000002', 'Grade 6', 'Middle', null, null, 'https://zoom.us/j/234567890'),
  ('10000000-0000-4000-8000-000000000003', 'Grade 7', 'Middle', null, null, 'https://zoom.us/j/345678901'),
  ('10000000-0000-4000-8000-000000000004', 'Grade 8', 'Middle', null, null, 'https://zoom.us/j/987654321'),
  ('10000000-0000-4000-8000-000000000005', 'Grade 9 (Matric)', 'Matric', 'Karachi', 'Science (Biology)', 'https://zoom.us/j/456789012'),
  ('10000000-0000-4000-8000-000000000006', 'Grade 10 (Matric)', 'Matric', 'Hyderabad', 'Computer Science', 'https://zoom.us/j/555123456'),
  ('10000000-0000-4000-8000-000000000007', 'Grade 11 (Inter)', 'Inter', 'Sukkur', 'Pre-Engineering', 'https://zoom.us/j/666234567'),
  ('10000000-0000-4000-8000-000000000008', 'Grade 12 (Inter)', 'Inter', 'Larkana', 'Pre-Medical', 'https://zoom.us/j/777345678')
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

-- 3. Teachers
insert into public.teachers (id, full_name, department, designation, cnic, phone, base_salary, allowances, deductions)
values
  ('30000000-0000-4000-8000-000000000001', 'Sarah Ahmed', 'Mathematics', 'Senior Lecturer', '42101-2345678-2', '03002114455', 65000, 8000, 2000),
  ('30000000-0000-4000-8000-000000000002', 'Usman Tariq', 'Science & Physics', 'Physics Specialist', '41304-3456789-1', '03013344556', 62000, 7000, 1500),
  ('30000000-0000-4000-8000-000000000003', 'Ayesha Siddiqui', 'English', 'English Lecturer', '42201-4567890-4', '03214455667', 58000, 6000, 1000),
  ('30000000-0000-4000-8000-000000000004', 'Hamza Raza', 'Computer Science', 'IT Lab Instructor', '45504-5678901-3', '03335566778', 60000, 7500, 1500),
  ('30000000-0000-4000-8000-000000000005', 'Nadia Rehman', 'Sindhi & Urdu', 'Language Teacher', '41201-9012345-8', '03349900112', 54000, 5000, 1000)
on conflict (id) do nothing;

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

-- 5. Timetable (Teacher Daily Class Schedule)
insert into public.timetable (id, teacher_id, class_id, subject, day, start_time)
values
  ('50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Mathematics', 'Mon', '08:30'),
  ('50000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 'Sindhi', 'Mon', '09:30'),
  ('50000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005', 'Physics', 'Tue', '09:30'),
  ('50000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'English', 'Wed', '10:30'),
  ('50000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000006', 'Computer Science', 'Sat', '09:00')
on conflict (id) do nothing;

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
  ('80000000-0000-4000-8000-000000000002', 'Parent-Teacher Meeting (PTM) This Friday', 'Progress reviews run 2:00 PM - 4:30 PM on campus and via Zoom.', 'parents', 'Principal Office')
on conflict (id) do nothing;

insert into public.staff_attendance (teacher_id, date, status)
values
  ('30000000-0000-4000-8000-000000000001', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000002', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000003', '2026-12-14', 'present'),
  ('30000000-0000-4000-8000-000000000004', '2026-12-14', 'late'),
  ('30000000-0000-4000-8000-000000000005', '2026-12-14', 'present')
on conflict (teacher_id, date) do nothing;

insert into public.staff_payroll (teacher_id, month, base_salary, allowances, deductions, status)
values
  ('30000000-0000-4000-8000-000000000001', 'December 2026', 65000, 8000, 2000, 'paid'),
  ('30000000-0000-4000-8000-000000000002', 'December 2026', 62000, 7000, 1500, 'paid'),
  ('30000000-0000-4000-8000-000000000003', 'December 2026', 58000, 6000, 1000, 'paid'),
  ('30000000-0000-4000-8000-000000000004', 'December 2026', 60000, 7500, 1500, 'pending'),
  ('30000000-0000-4000-8000-000000000005', 'December 2026', 54000, 5000, 1000, 'paid')
on conflict (teacher_id, month) do nothing;

insert into public.role_permissions (role, grants)
values
  ('admin', '{"users.view": true, "users.add": true, "users.remove": true, "classes.view": true, "classes.edit": true, "classes.zoom": true, "students.view": true, "students.enroll": true, "students.fees": true, "academics.attendance": true, "academics.assignments": true, "academics.results": true}'::jsonb),
  ('teacher', '{"users.view": true, "users.add": false, "users.remove": false, "classes.view": true, "classes.edit": false, "classes.zoom": false, "students.view": true, "students.enroll": false, "students.fees": false, "academics.attendance": true, "academics.assignments": true, "academics.results": true}'::jsonb),
  ('student', '{"users.view": false, "users.add": false, "users.remove": false, "classes.view": true, "classes.edit": false, "classes.zoom": false, "students.view": false, "students.enroll": false, "students.fees": false, "academics.attendance": false, "academics.assignments": false, "academics.results": true}'::jsonb),
  ('parent', '{"users.view": false, "users.add": false, "users.remove": false, "classes.view": true, "classes.edit": false, "classes.zoom": false, "students.view": false, "students.enroll": false, "students.fees": false, "academics.attendance": false, "academics.assignments": false, "academics.results": true}'::jsonb)
on conflict (role) do nothing;
