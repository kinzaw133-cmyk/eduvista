import Link from "next/link";
import { requireRole } from "@/lib/auth";
import {
  ArrowUpRightIcon,
  AwardIcon,
  CalendarCheckIcon,
  ClipboardListIcon,
  ClockIcon,
  MegaphoneIcon,
  MessageSquareIcon,
  SparklesIcon,
} from "@/components/icons";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { TeacherAnalytics } from "./teacher-charts";

export default async function TeacherOverviewPage() {
  const { s, p } = await requireRole("teacher", "admin");

  const [clRes, attRes, asgRes, ttRes, annRes, qryRes, myTchRes] = await Promise.all([
    s.from("classes").select("id, name").order("name"),
    s.from("attendance").select("student_id, status, date").order("date", { ascending: false }),
    s.from("assignments").select("id, class_id, title, due_date, classes(name)").order("due_date"),
    s.from("timetable").select("id, teacher_id, class_id, subject, day, start_time, classes(name), teachers(*)").order("start_time"),
    s.from("announcements").select("id, title, body, audience, author_name, created_at, classes(name)").order("created_at", { ascending: false }).limit(4),
    s.from("queries").select("id, subject, category, status, updated_at").eq("status", "open").order("updated_at", { ascending: false }).limit(5),
    s.from("teachers").select("*").eq("profile_id", p.id).maybeSingle(),
  ]);

  const sample = getSamplePortalBundle();
  const isSample = !clRes.data?.length;
  const classes = clRes.data?.length ? clRes.data : sample.classes;
  const attendance = attRes.data?.length ? attRes.data : sample.attendance;
  const assignments = asgRes.data?.length ? asgRes.data : sample.assignments;
  const allTimetable = ttRes.data?.length ? ttRes.data : sample.timetable;

  const teacherRecord = myTchRes.data;
  const mySchedule = teacherRecord
    ? allTimetable.filter((slot) => slot.teacher_id === teacherRecord.id)
    : [];
  const timetableToShow = mySchedule.length ? mySchedule : allTimetable.slice(0, 6);

  const rawAnnouncements = annRes.error
    ? sample.announcements
    : annRes.data?.length
      ? annRes.data
      : sample.announcements;
  const announcements = rawAnnouncements
    .filter((a) => a.audience === "all" || a.audience === "teachers")
    .slice(0, 3);

  const openQueries = qryRes.error ? [] : qryRes.data ?? [];
  const presentCount = attendance.filter((a) => a.status === "present").length;
  const attendanceRate = attendance.length ? Math.round((presentCount / attendance.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#0B1F44] via-[#123069] to-[#2563EB] p-6 text-white shadow-[0_20px_50px_rgba(11,31,68,0.22)]">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-gold">
              <SparklesIcon className="h-3.5 w-3.5" /> Faculty Portal
              {teacherRecord?.specialization
                ? ` · ${teacherRecord.specialization}`
                : teacherRecord?.department
                  ? ` · ${teacherRecord.department}`
                  : ""}
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Welcome, {p.full_name}</h1>
            <p className="text-xs text-blue-100/85">
              {isSample
                ? "Sample campus insights active until classes & students are added in Admin."
                : "Manage class attendance, grade assignments, publish exam marks, and review student queries."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/teacher/attendance" className="btn-lime">
              <CalendarCheckIcon className="h-4 w-4" /> Mark Attendance
            </Link>
            <Link
              href="/teacher/schedule"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/25"
            >
              <ClockIcon className="h-4 w-4" /> Daily Schedule
            </Link>
            <Link
              href="/teacher/assignments"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/25"
            >
              <ClipboardListIcon className="h-4 w-4" /> Assignments
            </Link>
            <Link
              href="/exams"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/25"
            >
              <AwardIcon className="h-4 w-4" /> Exams &amp; Results
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bento-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Attendance Rate</p>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <CalendarCheckIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold text-ink">{attendanceRate}%</p>
          <p className="mt-1 text-[11px] text-slate-500">{attendance.length} recent records tracked</p>
        </div>

        <div className="bento-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Active Assignments</p>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-blue-50 text-brand">
              <ClipboardListIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold text-ink">{assignments.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">Across {classes.length} classrooms</p>
        </div>

        <div className="bento-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Schedule Slots</p>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-50 text-amber-600">
              <ClockIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold text-ink">{timetableToShow.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {mySchedule.length ? "Assigned to your faculty profile" : "Weekly campus classes"}
          </p>
        </div>

        <div className="bento-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Open Queries</p>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-50 text-violet-600">
              <MessageSquareIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold text-ink">{openQueries.length}</p>
          <Link href="/queries" className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline">
            Open Queries Chat <ArrowUpRightIcon className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <TeacherAnalytics attendance={attendance} assignments={assignments} classes={classes} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="bento-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClockIcon className="h-4 w-4 text-brand" />
              <h2 className="text-sm font-bold text-ink">
                {mySchedule.length ? "My Weekly Teaching Schedule" : "Campus Class Timetable"}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/teacher/schedule" className="text-xs font-semibold text-brand hover:underline">
                Full Daily Schedule →
              </Link>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                {timetableToShow.length} sessions
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {timetableToShow.map((slot) => (
              <div
                key={slot.id}
                className="flex items-center justify-between rounded-2xl bg-slate-50/80 px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-ink">{slot.subject}</p>
                  <p className="text-xs text-slate-500">
                    {(slot.classes as { name?: string } | null)?.name ?? "Class"}
                    {(slot.teachers as { full_name?: string } | null)?.full_name
                      ? ` · ${(slot.teachers as { full_name?: string } | null)?.full_name}`
                      : ""}
                  </p>
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-brand">
                  {slot.day} · {String(slot.start_time).slice(0, 5)}
                </span>
              </div>
            ))}
            {!timetableToShow.length && (
              <p className="text-xs text-slate-400">No timetable slots scheduled yet.</p>
            )}
          </div>
        </div>

        <div className="bento-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MegaphoneIcon className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-bold text-ink">School Notices & Announcements</h2>
            </div>
            <Link href="/announcements" className="text-xs font-semibold text-brand hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-2.5">
            {announcements.map((item) => (
              <div key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-ink">{item.title}</p>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-700">
                    {item.audience}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
