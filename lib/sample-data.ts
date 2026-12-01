export const SAMPLE_CLASSES = [
  { id: "cls-1", name: "Grade 5", zoom_link: "https://zoom.us/j/123456789" },
  { id: "cls-2", name: "Grade 6", zoom_link: "https://zoom.us/j/234567890" },
  { id: "cls-3", name: "Grade 7", zoom_link: "https://zoom.us/j/345678901" },
  { id: "cls-4", name: "Grade 8", zoom_link: "https://zoom.us/j/987654321" },
  { id: "cls-5", name: "Grade 9", zoom_link: "https://zoom.us/j/456789012" },
  { id: "cls-6", name: "Grade 10", zoom_link: "https://zoom.us/j/555123456" },
];

export const SAMPLE_SUBJECTS = [
  { id: "sub-1", class_id: "cls-1", name: "Mathematics" },
  { id: "sub-2", class_id: "cls-1", name: "Science" },
  { id: "sub-3", class_id: "cls-1", name: "English" },
  { id: "sub-4", class_id: "cls-2", name: "General Science" },
  { id: "sub-5", class_id: "cls-2", name: "History" },
  { id: "sub-6", class_id: "cls-2", name: "Mathematics" },
  { id: "sub-7", class_id: "cls-3", name: "Algebra" },
  { id: "sub-8", class_id: "cls-3", name: "Geography" },
  { id: "sub-9", class_id: "cls-4", name: "English Literature" },
  { id: "sub-10", class_id: "cls-4", name: "Computer Science" },
  { id: "sub-11", class_id: "cls-5", name: "Biology" },
  { id: "sub-12", class_id: "cls-5", name: "Mathematics" },
  { id: "sub-13", class_id: "cls-5", name: "Urdu" },
  { id: "sub-14", class_id: "cls-6", name: "Physics" },
  { id: "sub-15", class_id: "cls-6", name: "Chemistry" },
  { id: "sub-16", class_id: "cls-6", name: "Mathematics" },
];

export const SAMPLE_TEACHERS = [
  { id: "tch-1", profile_id: "demo-teacher", full_name: "Sarah Ahmed", department: "Mathematics" },
  { id: "tch-2", profile_id: null, full_name: "Usman Tariq", department: "Science & Physics" },
  { id: "tch-3", profile_id: null, full_name: "Ayesha Siddiqui", department: "English" },
  { id: "tch-4", profile_id: null, full_name: "Hamza Raza", department: "Computer Science" },
  { id: "tch-5", profile_id: null, full_name: "Fatima Noor", department: "Chemistry" },
  { id: "tch-6", profile_id: null, full_name: "Bilal Qureshi", department: "History & Social" },
  { id: "tch-7", profile_id: null, full_name: "Kamran Siddiq", department: "Biology" },
  { id: "tch-8", profile_id: null, full_name: "Nadia Rehman", department: "Urdu & Islamiat" },
  { id: "tch-9", profile_id: null, full_name: "Tariq Mehmood", department: "Arts & Design" },
];

export const SAMPLE_STUDENTS = [
  {
    id: "stu-1",
    profile_id: "demo-student",
    parent_profile_id: null,
    full_name: "Amina Khan",
    class_id: "cls-1",
    parent_email: "amina.parent@eduvista.local",
    fee_total: 25000,
    fee_paid: 20000,
  },
  {
    id: "stu-2",
    profile_id: null,
    parent_profile_id: "demo-parent",
    full_name: "Bilal Raza",
    class_id: "cls-1",
    parent_email: "parent@eduvista.local",
    fee_total: 25000,
    fee_paid: 25000,
  },
  {
    id: "stu-3",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Rayyan Sheikh",
    class_id: "cls-2",
    parent_email: "rayyan.parent@eduvista.local",
    fee_total: 26000,
    fee_paid: 26000,
  },
  {
    id: "stu-4",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Maha Farooq",
    class_id: "cls-2",
    parent_email: "maha.parent@eduvista.local",
    fee_total: 26000,
    fee_paid: 13000,
  },
  {
    id: "stu-5",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Daniyal Mirza",
    class_id: "cls-3",
    parent_email: "daniyal.parent@eduvista.local",
    fee_total: 27000,
    fee_paid: 27000,
  },
  {
    id: "stu-6",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Sana Javed",
    class_id: "cls-3",
    parent_email: "sana.parent@eduvista.local",
    fee_total: 27000,
    fee_paid: 18000,
  },
  {
    id: "stu-7",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Hira Malik",
    class_id: "cls-4",
    parent_email: "hira.parent@eduvista.local",
    fee_total: 28000,
    fee_paid: 14000,
  },
  {
    id: "stu-8",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Omar Hassan",
    class_id: "cls-4",
    parent_email: "omar.parent@eduvista.local",
    fee_total: 28000,
    fee_paid: 28000,
  },
  {
    id: "stu-9",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Mariam Tariq",
    class_id: "cls-5",
    parent_email: "mariam.parent@eduvista.local",
    fee_total: 30000,
    fee_paid: 30000,
  },
  {
    id: "stu-10",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Arsalan Yousaf",
    class_id: "cls-5",
    parent_email: "arsalan.parent@eduvista.local",
    fee_total: 30000,
    fee_paid: 15000,
  },
  {
    id: "stu-11",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Zainab Ali",
    class_id: "cls-6",
    parent_email: "zainab.parent@eduvista.local",
    fee_total: 32000,
    fee_paid: 32000,
  },
  {
    id: "stu-12",
    profile_id: null,
    parent_profile_id: null,
    full_name: "Saad Mahmood",
    class_id: "cls-6",
    parent_email: "saad.parent@eduvista.local",
    fee_total: 32000,
    fee_paid: 22000,
  },
];

export const SAMPLE_TIMETABLE = [
  { id: "tt-1", teacher_id: "tch-1", class_id: "cls-1", subject: "Mathematics", day: "Mon", start_time: "08:30" },
  { id: "tt-2", teacher_id: "tch-2", class_id: "cls-1", subject: "Science", day: "Tue", start_time: "09:30" },
  { id: "tt-3", teacher_id: "tch-3", class_id: "cls-1", subject: "English", day: "Wed", start_time: "10:30" },
  { id: "tt-4", teacher_id: "tch-6", class_id: "cls-2", subject: "History", day: "Mon", start_time: "09:30" },
  { id: "tt-5", teacher_id: "tch-1", class_id: "cls-3", subject: "Algebra", day: "Thu", start_time: "11:00" },
  { id: "tt-6", teacher_id: "tch-4", class_id: "cls-4", subject: "Computer Science", day: "Tue", start_time: "10:30" },
  { id: "tt-7", teacher_id: "tch-7", class_id: "cls-5", subject: "Biology", day: "Wed", start_time: "08:30" },
  { id: "tt-8", teacher_id: "tch-8", class_id: "cls-5", subject: "Urdu", day: "Fri", start_time: "09:30" },
  { id: "tt-9", teacher_id: "tch-2", class_id: "cls-6", subject: "Physics", day: "Thu", start_time: "08:30" },
  { id: "tt-10", teacher_id: "tch-5", class_id: "cls-6", subject: "Chemistry", day: "Fri", start_time: "11:00" },
];

export const SAMPLE_ATTENDANCE = [
  { id: "att-1", student_id: "stu-1", date: "2026-11-24", status: "present" },
  { id: "att-2", student_id: "stu-1", date: "2026-11-25", status: "present" },
  { id: "att-3", student_id: "stu-1", date: "2026-11-26", status: "late" },
  { id: "att-4", student_id: "stu-1", date: "2026-11-27", status: "present" },
  { id: "att-5", student_id: "stu-1", date: "2026-11-28", status: "present" },
  { id: "att-6", student_id: "stu-1", date: "2026-11-29", status: "present" },
  { id: "att-7", student_id: "stu-2", date: "2026-11-26", status: "present" },
  { id: "att-8", student_id: "stu-2", date: "2026-11-27", status: "present" },
  { id: "att-9", student_id: "stu-2", date: "2026-11-28", status: "present" },
  { id: "att-10", student_id: "stu-2", date: "2026-11-29", status: "present" },
  { id: "att-11", student_id: "stu-3", date: "2026-11-29", status: "present" },
  { id: "att-12", student_id: "stu-4", date: "2026-11-29", status: "absent" },
  { id: "att-13", student_id: "stu-5", date: "2026-11-29", status: "present" },
  { id: "att-14", student_id: "stu-6", date: "2026-11-29", status: "present" },
  { id: "att-15", student_id: "stu-7", date: "2026-11-29", status: "late" },
  { id: "att-16", student_id: "stu-8", date: "2026-11-29", status: "present" },
  { id: "att-17", student_id: "stu-9", date: "2026-11-29", status: "present" },
  { id: "att-18", student_id: "stu-10", date: "2026-11-29", status: "present" },
  { id: "att-19", student_id: "stu-11", date: "2026-11-29", status: "present" },
  { id: "att-20", student_id: "stu-12", date: "2026-11-29", status: "present" },
];

export const SAMPLE_ASSIGNMENTS = [
  { id: "asg-1", class_id: "cls-1", title: "Fractions Worksheet #3", due_date: "2026-12-03", created_by: "demo-teacher" },
  { id: "asg-2", class_id: "cls-1", title: "Solar System Diagram & Notes", due_date: "2026-12-06", created_by: "demo-teacher" },
  { id: "asg-3", class_id: "cls-1", title: "Reading Comprehension: Space", due_date: "2026-12-09", created_by: "demo-teacher" },
  { id: "asg-4", class_id: "cls-2", title: "Indus Valley Civilization Summary", due_date: "2026-12-04", created_by: "demo-teacher" },
  { id: "asg-5", class_id: "cls-3", title: "Linear Equations Practice Set", due_date: "2026-12-05", created_by: "demo-teacher" },
  { id: "asg-6", class_id: "cls-4", title: "Essay: Renewable Energy", due_date: "2026-12-08", created_by: "demo-teacher" },
  { id: "asg-7", class_id: "cls-4", title: "Python Loops Mini-Project", due_date: "2026-12-11", created_by: "demo-teacher" },
  { id: "asg-8", class_id: "cls-5", title: "Cell Structure Lab Diagram", due_date: "2026-12-07", created_by: "demo-teacher" },
  { id: "asg-9", class_id: "cls-6", title: "Kinematics Lab Report", due_date: "2026-12-10", created_by: "demo-teacher" },
  { id: "asg-10", class_id: "cls-6", title: "Organic Chemistry Balancing Sheet", due_date: "2026-12-12", created_by: "demo-teacher" },
];

export const SAMPLE_RESULTS = [
  { id: "res-1", student_id: "stu-1", subject: "Mathematics", marks: 94, total: 100 },
  { id: "res-2", student_id: "stu-1", subject: "Science", marks: 89, total: 100 },
  { id: "res-3", student_id: "stu-1", subject: "English", marks: 91, total: 100 },
  { id: "res-4", student_id: "stu-1", subject: "Computer Basics", marks: 96, total: 100 },
  { id: "res-5", student_id: "stu-1", subject: "Urdu", marks: 88, total: 100 },
  { id: "res-6", student_id: "stu-2", subject: "Mathematics", marks: 87, total: 100 },
  { id: "res-7", student_id: "stu-2", subject: "Science", marks: 92, total: 100 },
  { id: "res-8", student_id: "stu-2", subject: "English", marks: 85, total: 100 },
  { id: "res-9", student_id: "stu-2", subject: "Urdu", marks: 90, total: 100 },
  { id: "res-10", student_id: "stu-3", subject: "General Science", marks: 91, total: 100 },
  { id: "res-11", student_id: "stu-5", subject: "Algebra", marks: 93, total: 100 },
  { id: "res-12", student_id: "stu-8", subject: "Computer Science", marks: 95, total: 100 },
  { id: "res-13", student_id: "stu-11", subject: "Physics", marks: 90, total: 100 },
];

export const SAMPLE_ANNOUNCEMENTS = [
  {
    id: "ann-1",
    title: "Winter Term Assessment Schedule Released",
    body: "Mid-term assessments begin Dec 14 across Grades 5–10. Please review subject timetables and clear Term 2 dues.",
    audience: "all",
    class_id: null,
    author_id: "demo-admin",
    author_name: "Demo Principal",
    created_at: "2026-11-30T09:00:00.000Z",
  },
  {
    id: "ann-2",
    title: "Parent-Teacher Meeting (PTM) This Friday",
    body: "Individual 15-minute progress reviews run 2:00 PM – 4:30 PM via Zoom and on campus.",
    audience: "parents",
    class_id: null,
    author_id: "demo-admin",
    author_name: "Demo Principal",
    created_at: "2026-11-29T14:30:00.000Z",
  },
  {
    id: "ann-3",
    title: "Grade 5 Science Project Guidelines",
    body: "Submit your Solar System diagram notes on the Student Dashboard before Dec 6.",
    audience: "students",
    class_id: "cls-1",
    author_id: "demo-teacher",
    author_name: "Sarah Ahmed",
    created_at: "2026-11-28T11:15:00.000Z",
  },
  {
    id: "ann-4",
    title: "Faculty Attendance Audit Reminder",
    body: "All homeroom teachers should finalize daily attendance entries before 11:30 AM.",
    audience: "teachers",
    class_id: null,
    author_id: "demo-admin",
    author_name: "Demo Principal",
    created_at: "2026-11-27T08:45:00.000Z",
  },
];

export const SAMPLE_FEE_PAYMENTS = [
  {
    id: "pay-1",
    student_id: "stu-1",
    amount: 12000,
    receipt_no: "EV-2026-1001",
    note: "Term 2 Admission & Tuition",
    paid_at: "2026-10-15T09:20:00.000Z",
  },
  {
    id: "pay-2",
    student_id: "stu-1",
    amount: 8000,
    receipt_no: "EV-2026-1042",
    note: "Term 2 Second Installment",
    paid_at: "2026-11-18T11:05:00.000Z",
  },
  {
    id: "pay-3",
    student_id: "stu-2",
    amount: 25000,
    receipt_no: "EV-2026-1015",
    note: "Full Term 2 Fee Payment",
    paid_at: "2026-10-20T10:00:00.000Z",
  },
  {
    id: "pay-4",
    student_id: "stu-11",
    amount: 32000,
    receipt_no: "EV-2026-1030",
    note: "Grade 10 Full Term Fee",
    paid_at: "2026-11-02T12:30:00.000Z",
  },
];

export const SAMPLE_SUBMISSIONS = [
  {
    id: "subm-1",
    assignment_id: "asg-1",
    student_id: "stu-1",
    submission_url: "https://docs.google.com/document/d/demo-fractions",
    note: "Completed exercises 1–10 with steps.",
    grade: "A+ (95%)",
    submitted_at: "2026-11-29T16:10:00.000Z",
  },
  {
    id: "subm-2",
    assignment_id: "asg-7",
    student_id: "stu-8",
    submission_url: "https://github.com/demo/python-loops",
    note: "Loops lab repo submitted.",
    grade: "Pending",
    submitted_at: "2026-11-30T10:20:00.000Z",
  },
];

export const SAMPLE_PROFILES = [
  { id: "demo-admin", full_name: "Demo Principal", role: "admin" },
  { id: "demo-teacher", full_name: "Sarah Ahmed", role: "teacher" },
  { id: "demo-student", full_name: "Amina Khan", role: "student" },
  { id: "demo-parent", full_name: "Demo Parent", role: "parent" },
];

export const DEFAULT_ROLE_GRANTS: Record<"admin" | "teacher" | "student" | "parent", Record<string, boolean>> = {
  admin: {
    "users.view": true, "users.add": true, "users.remove": true,
    "classes.view": true, "classes.edit": true, "classes.zoom": true,
    "students.view": true, "students.enroll": true, "students.fees": true,
    "academics.attendance": true, "academics.assignments": true, "academics.results": true,
  },
  teacher: {
    "users.view": true, "users.add": false, "users.remove": false,
    "classes.view": true, "classes.edit": false, "classes.zoom": false,
    "students.view": true, "students.enroll": false, "students.fees": false,
    "academics.attendance": true, "academics.assignments": true, "academics.results": true,
  },
  student: {
    "users.view": false, "users.add": false, "users.remove": false,
    "classes.view": true, "classes.edit": false, "classes.zoom": false,
    "students.view": false, "students.enroll": false, "students.fees": false,
    "academics.attendance": false, "academics.assignments": false, "academics.results": true,
  },
  parent: {
    "users.view": false, "users.add": false, "users.remove": false,
    "classes.view": true, "classes.edit": false, "classes.zoom": false,
    "students.view": false, "students.enroll": false, "students.fees": false,
    "academics.attendance": false, "academics.assignments": false, "academics.results": true,
  },
};

export const SAMPLE_AUDIT_LOGS = [
  { id: "log-1", actor: "Principal", detail: "Enabled 'Mark daily attendance' for Teacher", created_at: "2026-11-30T09:40:00.000Z" },
  { id: "log-2", actor: "Principal", detail: "Restricted 'Record fee payments' to Admin only", created_at: "2026-11-30T09:15:00.000Z" },
  { id: "log-3", actor: "Principal", detail: "Granted 'Manage Zoom links' to Admin / Principal", created_at: "2026-11-29T16:20:00.000Z" },
  { id: "log-4", actor: "Principal", detail: "Enabled 'View & publish grades' for Student & Parent", created_at: "2026-11-28T11:05:00.000Z" },
  { id: "log-5", actor: "System", detail: "Initialized campus RLS role baseline policies", created_at: "2026-11-25T08:30:00.000Z" },
];

/** Builds pre-joined sample datasets for empty Supabase portals. */
export function getSamplePortalBundle() {
  const classMap = new Map(SAMPLE_CLASSES.map((c) => [c.id, c]));
  const teacherMap = new Map(SAMPLE_TEACHERS.map((t) => [t.id, t]));
  const studentMap = new Map(SAMPLE_STUDENTS.map((s) => [s.id, s]));
  const assignmentMap = new Map(SAMPLE_ASSIGNMENTS.map((a) => [a.id, a]));

  return {
    profiles: SAMPLE_PROFILES,
    teachers: SAMPLE_TEACHERS,
    classes: SAMPLE_CLASSES.map((c) => ({
      ...c,
      subjects: SAMPLE_SUBJECTS.filter((s) => s.class_id === c.id).map((s) => ({ name: s.name })),
    })),
    students: SAMPLE_STUDENTS.map((s) => ({
      ...s,
      classes: s.class_id ? { name: classMap.get(s.class_id)?.name ?? "Class" } : null,
    })),
    attendance: SAMPLE_ATTENDANCE,
    assignments: SAMPLE_ASSIGNMENTS.map((a) => ({
      ...a,
      classes: { name: classMap.get(a.class_id)?.name ?? "Class" },
    })),
    results: SAMPLE_RESULTS,
    timetable: SAMPLE_TIMETABLE.map((t) => ({
      ...t,
      classes: { name: classMap.get(t.class_id)?.name ?? "Class" },
      teachers: t.teacher_id ? { full_name: teacherMap.get(t.teacher_id)?.full_name ?? "Faculty" } : null,
    })),
    announcements: SAMPLE_ANNOUNCEMENTS.map((a) => ({
      ...a,
      classes: a.class_id ? { name: classMap.get(a.class_id)?.name ?? "Class" } : null,
    })),
    feePayments: SAMPLE_FEE_PAYMENTS,
    submissions: SAMPLE_SUBMISSIONS.map((sub) => ({
      ...sub,
      students: { full_name: studentMap.get(sub.student_id)?.full_name ?? "Student" },
      assignments: { title: assignmentMap.get(sub.assignment_id)?.title ?? "Assignment" },
    })),
  };
}
