"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { PieChartCard, type PieSlice } from "@/components/pie-chart";
import {
  ArrowUpRightIcon,
  BookOpenIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  GraduationCapIcon,
  MegaphoneIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
  VideoIcon,
  WalletIcon,
} from "@/components/icons";

interface TeacherRow {
  id: string;
  full_name: string;
  department: string | null;
}

interface StudentRow {
  id: string;
  full_name: string;
  fee_total: number;
  fee_paid: number;
  classes?: { name: string } | null;
}

interface ClassRow {
  id: string;
  name: string;
  zoom_link: string | null;
  subjects?: Array<{ name: string }>;
}

interface AttendanceRow {
  id: string;
  status: string;
  date: string;
}

interface AssignmentRow {
  id: string;
  title: string;
  due_date: string | null;
  classes?: { name: string } | null;
}

interface ResultRow {
  id: string;
  marks: number;
  total: number;
}

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  audience: string;
  author_name?: string;
}

interface OverviewProps {
  adminName: string;
  teachers: TeacherRow[];
  students: StudentRow[];
  classes: ClassRow[];
  attendance: AttendanceRow[];
  assignments: AssignmentRow[];
  results: ResultRow[];
  announcements?: AnnouncementRow[];
}

const AVATAR_GRADIENTS = [
  "from-indigo-500 to-violet-500",
  "from-emerald-400 to-teal-500",
  "from-amber-400 to-orange-500",
  "from-sky-400 to-blue-600",
];

const PIE_PALETTE = [
  "#2563EB",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#0EA5E9",
  "#EC4899",
  "#14B8A6",
];

const CALENDAR_WEEKS = [
  {
    month: "November, 2026",
    days: [
      { label: "Mon", date: "16", note: "3 classes active · Math quiz" },
      { label: "Tue", date: "17", note: "Science lab prep & fee check" },
      { label: "Wed", date: "18", note: "Faculty sync · 2 assignments" },
      { label: "Thu", date: "19", note: "Mid-term review & Zoom sessions" },
      { label: "Fri", date: "20", note: "Weekly attendance audit" },
      { label: "Sat", date: "21", note: "Parent portal fee reminders" },
    ],
  },
  {
    month: "November, 2026",
    days: [
      { label: "Mon", date: "23", note: "Grade 5 Fractions review" },
      { label: "Tue", date: "24", note: "Grade 8 Essay feedback" },
      { label: "Wed", date: "25", note: "Staff department check-in" },
      { label: "Thu", date: "26", note: "Zoom classrooms audit" },
      { label: "Fri", date: "27", note: "Fee reconciliation & reports" },
      { label: "Sat", date: "28", note: "Weekend study hall" },
    ],
  },
];

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function OverviewClient({
  adminName,
  teachers,
  students,
  classes,
  attendance,
  assignments,
  results,
  announcements = [],
}: OverviewProps) {
  const [feeMode, setFeeMode] = useState<"collected" | "pending" | "all">("all");
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  const [activeBar, setActiveBar] = useState(4);
  const [weekIndex, setWeekIndex] = useState(0);
  const [selectedDay, setSelectedDay] = useState("19");
  const [activityFilter, setActivityFilter] = useState<"all" | "students" | "teachers" | "classes">("all");
  const [showSpotlight, setShowSpotlight] = useState(true);
  const [feePieView, setFeePieView] = useState<"amount" | "students">("amount");
  const [academicPieView, setAcademicPieView] = useState<"grades" | "faculty">("grades");
  const { t } = useLanguage();

  const feeSummary = useMemo(() => {
    const total = students.reduce((sum, s) => sum + Number(s.fee_total ?? 0), 0);
    const paid = students.reduce((sum, s) => sum + Number(s.fee_paid ?? 0), 0);
    const pending = Math.max(total - paid, 0);
    const pct = total > 0 ? Math.round((paid / total) * 100) : 0;
    return { total, paid, pending, pct };
  }, [students]);

  const presentCount = attendance.filter((a) => a.status === "present").length;
  const attendancePct = attendance.length > 0 ? Math.round((presentCount / attendance.length) * 100) : 92;

  const avgScore = useMemo(() => {
    if (!results.length) return 90;
    const sum = results.reduce((acc, r) => acc + (Number(r.total) > 0 ? (Number(r.marks) / Number(r.total)) * 100 : 0), 0);
    return Math.round(sum / results.length);
  }, [results]);

  const growthBars = useMemo(() => {
    const base = attendancePct || 85;
    if (period === "weekly") {
      return [
        { label: "Mon", pct: Math.max(58, base - 16), count: `${Math.max(1, students.length - 1)} present` },
        { label: "Tue", pct: Math.max(66, base - 10), count: `${students.length} enrolled` },
        { label: "Wed", pct: Math.max(74, base - 5), count: `${classes.length} classes` },
        { label: "Thu", pct: Math.min(96, base + 4), count: `${assignments.length} tasks` },
        { label: "Fri", pct: Math.min(98, base + 8), count: `${attendancePct}% attendance` },
      ];
    }
    return [
      { label: "W1", pct: 72, count: "72% target" },
      { label: "W2", pct: 79, count: "79% target" },
      { label: "W3", pct: 86, count: "86% target" },
      { label: "W4", pct: Math.min(97, avgScore + 4), count: `${avgScore}% avg score` },
      { label: "Now", pct: Math.min(99, feeSummary.pct + 15), count: `${feeSummary.pct}% fees` },
    ];
  }, [period, attendancePct, students.length, classes.length, assignments.length, avgScore, feeSummary.pct]);

  const paidStudents = students.filter((s) => Number(s.fee_paid) >= Number(s.fee_total)).length;
  const topUnpaidStudent = students
    .filter((s) => Number(s.fee_total) > Number(s.fee_paid))
    .sort((a, b) => Number(b.fee_total) - Number(b.fee_paid) - (Number(a.fee_total) - Number(a.fee_paid)))[0];

  const tickTotal = 34;
  const activeRatio = period === "weekly" ? attendancePct / 100 : feeSummary.pct / 100;
  const litTicks = Math.max(6, Math.round(tickTotal * Math.min(1, Math.max(0.2, activeRatio))));

  const currentWeek = CALENDAR_WEEKS[weekIndex];
  const selectedDayInfo = currentWeek.days.find((d) => d.date === selectedDay) ?? currentWeek.days[0];

  const activityItems = useMemo(() => {
    const items: Array<{ id: string; group: "students" | "teachers" | "classes"; title: string; meta: string; badge: string }> = [
      ...students.slice(0, 3).map((s) => ({
        id: `stu-${s.id}`,
        group: "students" as const,
        title: `${s.full_name} enrolled`,
        meta: `${s.classes?.name ?? "Unassigned"} · Fee ${s.fee_paid}/${s.fee_total}`,
        badge: Number(s.fee_paid) >= Number(s.fee_total) ? "Paid" : "Pending",
      })),
      ...teachers.slice(0, 2).map((t) => ({
        id: `tch-${t.id}`,
        group: "teachers" as const,
        title: `${t.full_name} active`,
        meta: `${t.department ?? "General"} department`,
        badge: "Faculty",
      })),
      ...assignments.slice(0, 2).map((a) => ({
        id: `asg-${a.id}`,
        group: "classes" as const,
        title: a.title,
        meta: `${a.classes?.name ?? "Class"} · Due ${a.due_date ?? "TBD"}`,
        badge: "Task",
      })),
    ];
    return activityFilter === "all" ? items.slice(0, 5) : items.filter((item) => item.group === activityFilter);
  }, [students, teachers, assignments, activityFilter]);

  const displayedFee =
    feeMode === "collected" ? feeSummary.paid : feeMode === "pending" ? feeSummary.pending : feeSummary.total;

  const feePieSlices = useMemo<PieSlice[]>(() => {
    if (feePieView === "amount") {
      return [
        {
          id: "collected",
          label: "Collected Fees",
          value: feeSummary.paid,
          color: "#2563EB",
          displayValue: `Rs. ${feeSummary.paid.toLocaleString()}`,
        },
        {
          id: "pending",
          label: "Pending Balance",
          value: feeSummary.pending,
          color: "#F59E0B",
          displayValue: `Rs. ${feeSummary.pending.toLocaleString()}`,
        },
      ];
    }

    const cleared = students.filter((s) => Number(s.fee_total) > 0 && Number(s.fee_paid) >= Number(s.fee_total)).length;
    const partial = students.filter((s) => Number(s.fee_paid) > 0 && Number(s.fee_paid) < Number(s.fee_total)).length;
    const unpaid = Math.max(students.length - cleared - partial, 0);
    return [
      { id: "cleared", label: "Fully Paid", value: cleared, color: "#10B981", displayValue: `${cleared} students` },
      { id: "partial", label: "Partial Paid", value: partial, color: "#F59E0B", displayValue: `${partial} students` },
      { id: "unpaid", label: "Unpaid", value: unpaid, color: "#F43F5E", displayValue: `${unpaid} students` },
    ];
  }, [feePieView, feeSummary.paid, feeSummary.pending, students]);

  const attendancePieSlices = useMemo<PieSlice[]>(() => {
    const present = attendance.filter((a) => a.status === "present").length;
    const late = attendance.filter((a) => a.status === "late").length;
    const absent = attendance.filter((a) => a.status === "absent").length;
    return [
      { id: "present", label: "Present", value: present, color: "#10B981", displayValue: `${present} days` },
      { id: "late", label: "Late", value: late, color: "#F59E0B", displayValue: `${late} days` },
      { id: "absent", label: "Absent", value: absent, color: "#F43F5E", displayValue: `${absent} days` },
    ];
  }, [attendance]);

  const classEnrollmentSlices = useMemo<PieSlice[]>(() => {
    const counts = new Map<string, number>();
    for (const s of students) {
      const clsName = s.classes?.name ?? "Unassigned";
      counts.set(clsName, (counts.get(clsName) ?? 0) + 1);
    }
    const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    const head = entries.slice(0, 6);
    const tailCount = entries.slice(6).reduce((sum, [, count]) => sum + count, 0);
    const slices = head.map(([name, count], idx) => ({
      id: `cls-${name}`,
      label: name,
      value: count,
      color: PIE_PALETTE[idx % PIE_PALETTE.length],
      displayValue: `${count} ${count === 1 ? "student" : "students"}`,
    }));
    if (tailCount > 0) {
      slices.push({
        id: "cls-other",
        label: "Other Classes",
        value: tailCount,
        color: "#64748B",
        displayValue: `${tailCount} students`,
      });
    }
    return slices;
  }, [students]);

  const academicOrFacultySlices = useMemo<PieSlice[]>(() => {
    if (academicPieView === "grades") {
      let aPlus = 0;
      let aGrade = 0;
      let bGrade = 0;
      let below = 0;
      for (const r of results) {
        const pct = Number(r.total) > 0 ? (Number(r.marks) / Number(r.total)) * 100 : 0;
        if (pct >= 90) aPlus += 1;
        else if (pct >= 80) aGrade += 1;
        else if (pct >= 70) bGrade += 1;
        else below += 1;
      }
      return [
        { id: "a-plus", label: "A+ (90%+)", value: aPlus, color: "#10B981", displayValue: `${aPlus} scores` },
        { id: "a-grade", label: "A (80–89%)", value: aGrade, color: "#2563EB", displayValue: `${aGrade} scores` },
        { id: "b-grade", label: "B (70–79%)", value: bGrade, color: "#8B5CF6", displayValue: `${bGrade} scores` },
        { id: "below", label: "Below 70%", value: below, color: "#F59E0B", displayValue: `${below} scores` },
      ];
    }

    const deptCounts = new Map<string, number>();
    for (const t of teachers) {
      const dept = (t.department || "General").trim();
      deptCounts.set(dept, (deptCounts.get(dept) ?? 0) + 1);
    }
    const entries = Array.from(deptCounts.entries()).sort((a, b) => b[1] - a[1]);
    const head = entries.slice(0, 5);
    const tailCount = entries.slice(5).reduce((sum, [, count]) => sum + count, 0);
    const slices = head.map(([dept, count], idx) => ({
      id: `dept-${dept}`,
      label: dept,
      value: count,
      color: PIE_PALETTE[idx % PIE_PALETTE.length],
      displayValue: `${count} faculty`,
    }));
    if (tailCount > 0) {
      slices.push({
        id: "dept-other",
        label: "Other Depts",
        value: tailCount,
        color: "#64748B",
        displayValue: `${tailCount} faculty`,
      });
    }
    return slices;
  }, [academicPieView, results, teachers]);

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0B1F44] via-[#13326B] to-[#1D4ED8] p-6 text-white shadow-[0_20px_50px_rgba(11,31,68,0.22)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-brand/30 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="space-y-2.5">
              <p className="text-xs font-medium uppercase tracking-widest text-indigo-200/70">
                {t.dashboard.welcomeBack}, {adminName}
              </p>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                {t.dashboard.heroHeadline}
              </h1>
              <p className="text-sm text-indigo-100/75">
                {classes.length} classes active, {students.length} students enrolled, and {assignments.length} assignments scheduled.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link href="/admin/students" className="btn-lime">
                  {t.dashboard.manageStudents}
                </Link>
                <Link
                  href="/exams"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
                >
                  Exams &amp; Results
                </Link>
                <Link
                  href="/teacher/schedule"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
                >
                  Teacher Daily Schedule
                </Link>
                <Link
                  href="/bise"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
                >
                  Sindh BISE Exams
                </Link>
                <Link
                  href="/alerts"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
                >
                  WhatsApp Alerts
                </Link>
                <Link
                  href="/admin/staff-compliance"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
                >
                  Staff &amp; SEMIS
                </Link>
                <Link
                  href="/admin/permissions"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
                >
                  <ShieldCheckIcon className="h-4 w-4" />
                  {t.dashboard.rolesPermissions}
                </Link>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">
              <div className="flex -space-x-2.5">
                {teachers.slice(0, 4).map((t, i) => (
                  <div
                    key={t.id}
                    title={t.full_name}
                    className={`grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br ${AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length]} text-xs font-bold text-white ring-2 ring-[#1B173D] transition-transform duration-200 hover:-translate-y-1`}
                  >
                    {initials(t.full_name)}
                  </div>
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-indigo-100/80">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {teachers.length} faculty members active
              </span>
            </div>
          </div>
        </section>

        {/* Top 3 Bento Cards */}
        <section className="grid gap-5 md:grid-cols-3">
          {/* Team / Faculty Card */}
          <div className="bento-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-ink">Faculty Team</h2>
                <p className="text-xs text-slate-400">{teachers.length} active teachers</p>
              </div>
              <Link
                href="/admin/teachers"
                className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-navy hover:text-white"
                title="Manage teachers"
              >
                <ArrowUpRightIcon className="h-4 w-4" />
              </Link>
            </div>
            <div className="my-4 grid grid-cols-2 gap-3">
              {teachers.slice(0, 4).map((t, i) => (
                <div key={t.id} className="flex items-center gap-2.5 rounded-2xl bg-slate-50/80 p-2 transition hover:bg-indigo-50/70">
                  <div
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br ${AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length]} text-[11px] font-bold text-white`}
                  >
                    {initials(t.full_name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">{t.full_name.split(" ")[0]}</p>
                    <p className="truncate text-[10px] text-slate-400">{t.department ?? "Staff"}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/admin/teachers" className="text-xs font-semibold text-brand hover:underline">
              View all faculty →
            </Link>
          </div>

          {/* Fee Revenue Analytics Card */}
          <div className="bento-card flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-xl bg-indigo-50 text-brand">
                  <WalletIcon className="h-4 w-4" />
                </span>
                <span className="text-sm font-bold text-ink">Fees</span>
              </div>
              <div className="flex rounded-full bg-slate-100 p-0.5 text-[10px] font-semibold">
                {(["all", "collected", "pending"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFeeMode(tab)}
                    className={`rounded-full px-2 py-0.5 capitalize transition ${
                      feeMode === tab ? "bg-navy text-white shadow-sm" : "text-slate-500 hover:text-ink"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="my-4">
              <div className="text-3xl font-extrabold tracking-tight text-ink tabular-nums">
                Rs. {displayedFee.toLocaleString()}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {feeSummary.pct}% collected · Rs. {feeSummary.pending.toLocaleString()} remaining
              </p>
            </div>

            <div className="space-y-2">
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand via-indigo-500 to-violet-400 transition-all duration-500"
                  style={{ width: `${Math.max(8, feeSummary.pct)}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Paid: Rs. {feeSummary.paid.toLocaleString()}</span>
                <span>Total: Rs. {feeSummary.total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Interactive Growth Pill Chart */}
          <div className="bento-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-ink">Growth</h2>
                <p className="text-xs text-slate-400">{growthBars[activeBar]?.count}</p>
              </div>
              <span className="rounded-full bg-navy px-2.5 py-1 text-[11px] font-bold text-gold tabular-nums">
                +{growthBars[activeBar]?.pct ?? 90}%
              </span>
            </div>

            <div className="mt-4 flex h-32 items-end justify-between gap-2.5 px-1">
              {growthBars.map((bar, idx) => {
                const isSelected = idx === activeBar;
                return (
                  <button
                    key={bar.label}
                    type="button"
                    onMouseEnter={() => setActiveBar(idx)}
                    onClick={() => setActiveBar(idx)}
                    className="group flex flex-1 flex-col items-center gap-1.5 focus:outline-none"
                  >
                    <div className="flex h-24 w-full items-end justify-center">
                      <div
                        className={`w-6 rounded-full transition-all duration-300 ${
                          isSelected
                            ? "bg-gradient-to-t from-brand to-indigo-400 shadow-glow"
                            : "bg-indigo-100 group-hover:bg-indigo-200"
                        }`}
                        style={{ height: `${bar.pct}%` }}
                      />
                    </div>
                    <span className={`text-[10px] font-semibold ${isSelected ? "text-navy" : "text-slate-400"}`}>
                      {bar.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pie Charts Analytics Grid */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">{t.dashboard.pieSectionTitle}</h2>
              <p className="text-xs text-slate-400">{t.dashboard.pieSectionSub}</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
              {students.length} students · {attendance.length} attendance logs
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <PieChartCard
              title={t.dashboard.feeShare}
              subtitle={feePieView === "amount" ? "Collected vs remaining dues" : "Student fee clearance status"}
              slices={feePieSlices}
              headerRight={
                <div className="flex rounded-full bg-slate-100 p-0.5 text-[10px] font-semibold">
                  {(["amount", "students"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setFeePieView(mode)}
                      className={`rounded-full px-2 py-0.5 capitalize transition ${
                        feePieView === mode ? "bg-navy text-white shadow-sm" : "text-slate-500 hover:text-ink"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              }
            />

            <PieChartCard
              title={t.dashboard.attendanceMix}
              subtitle={`${attendance.length} tracked attendance entries`}
              badge={`${attendancePct}% Present`}
              slices={attendancePieSlices}
            />

            <PieChartCard
              title={t.dashboard.enrollmentByClass}
              subtitle="Student distribution across grades"
              badge={`${classes.length} classes`}
              slices={classEnrollmentSlices}
            />

            <PieChartCard
              title={academicPieView === "grades" ? t.dashboard.examGrades : t.dashboard.facultyDept}
              subtitle={
                academicPieView === "grades"
                  ? `${results.length} graded exam records`
                  : `${teachers.length} active faculty members`
              }
              slices={academicOrFacultySlices}
              headerRight={
                <div className="flex rounded-full bg-slate-100 p-0.5 text-[10px] font-semibold">
                  {(["grades", "faculty"] as const).map((view) => (
                    <button
                      key={view}
                      type="button"
                      onClick={() => setAcademicPieView(view)}
                      className={`rounded-full px-2 py-0.5 capitalize transition ${
                        academicPieView === view ? "bg-navy text-white shadow-sm" : "text-slate-500 hover:text-ink"
                      }`}
                    >
                      {view}
                    </button>
                  ))}
                </div>
              }
            />
          </div>
        </section>

        {/* Lower Bento Row */}
        <section className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          {/* Segmented Fulfillment / Attendance Card */}
          <div className="bento-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-ink">School Pulse</h2>
                <p className="text-xs text-slate-400">Attendance & fee completion</p>
              </div>
              <div className="flex rounded-full bg-slate-100 p-1 text-xs font-semibold">
                {(["weekly", "monthly"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`rounded-full px-3 py-1 capitalize transition ${
                      period === p ? "bg-navy text-white shadow-sm" : "text-slate-500 hover:text-ink"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink tabular-nums">
                {period === "weekly" ? presentCount : paidStudents}
              </span>
              <span className="text-lg font-semibold text-slate-400 tabular-nums">
                / {period === "weekly" ? attendance.length || 1 : students.length || 1}
              </span>
              <span className="ml-2 text-xs font-medium text-emerald-600">
                {period === "weekly" ? `${attendancePct}% attendance` : `${feeSummary.pct}% fully paid`}
              </span>
            </div>

            <div className="flex items-center gap-1" aria-label="Segmented progress bar">
              {Array.from({ length: tickTotal }).map((_, i) => (
                <span
                  key={i}
                  className={`h-6 flex-1 rounded-full transition-all duration-300 ${
                    i < litTicks ? "bg-gradient-to-t from-brand to-indigo-400" : "bg-slate-200/80"
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl bg-slate-50 p-3.5 transition hover:bg-indigo-50/60">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <GraduationCapIcon className="h-4 w-4 text-brand" />
                  <span>Students</span>
                </div>
                <div className="mt-1 text-xl font-bold text-ink tabular-nums">{students.length}</div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3.5 transition hover:bg-indigo-50/60">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <BookOpenIcon className="h-4 w-4 text-brand" />
                  <span>Avg Marks</span>
                </div>
                <div className="mt-1 text-xl font-bold text-ink tabular-nums">{avgScore}%</div>
              </div>
            </div>
          </div>

          {/* Right Stack inside Center Column */}
          <div className="flex flex-col gap-4">
            {showSpotlight && (
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0B1F44] to-[#1D4ED8] p-5 text-white shadow-bento transition-all duration-300 hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold/20 px-2.5 py-0.5 text-[10px] font-semibold text-gold">
                      <SparklesIcon className="h-3 w-3" /> Attention needed
                    </span>
                    <h3 className="mt-2 text-sm font-bold">
                      {topUnpaidStudent
                        ? `Fee due · ${topUnpaidStudent.full_name}`
                        : "All student fees up to date"}
                    </h3>
                    <p className="mt-0.5 text-xs text-indigo-100/75">
                      {topUnpaidStudent
                        ? `Rs. ${(Number(topUnpaidStudent.fee_total) - Number(topUnpaidStudent.fee_paid)).toLocaleString()} balance remaining`
                        : "Every enrolled student has cleared current fees."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSpotlight(false)}
                    className="rounded-full bg-white/10 px-2 py-1 text-[11px] text-white/75 hover:bg-white/20"
                  >
                    ✕
                  </button>
                </div>
                <div className="mt-3">
                  <Link href="/admin/students" className="text-xs font-semibold text-gold hover:underline">
                    Open fee ledger →
                  </Link>
                </div>
              </div>
            )}

            <div className="bento-card flex flex-1 flex-col justify-between bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/70">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand">Academic scale</span>
                <h3 className="mt-1 text-base font-bold text-ink">Grow without limits</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Manage class subjects, Zoom rooms, and role access permissions cleanly in one place.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-navy">{classes.length} active classrooms</span>
                <div className="flex gap-1.5">
                  <Link href="/admin/timetable" className="btn-secondary !rounded-full !px-3 !py-1.5 !text-xs">
                    <ClockIcon className="h-3.5 w-3.5" /> Timetable
                  </Link>
                  <Link href="/admin/classes" className="btn !rounded-full !px-3.5 !py-1.5 !text-xs">
                    Open classes
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Right Rail */}
      <aside className="space-y-5">
        {/* Interactive Calendar Strip */}
        <div className="bento-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">{currentWeek.month}</h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = weekIndex === 0 ? 1 : 0;
                  setWeekIndex(next);
                  setSelectedDay(CALENDAR_WEEKS[next].days[0].date);
                }}
                className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-navy hover:text-white"
              >
                <ChevronLeftIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = weekIndex === 1 ? 0 : 1;
                  setWeekIndex(next);
                  setSelectedDay(CALENDAR_WEEKS[next].days[0].date);
                }}
                className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-navy hover:text-white"
              >
                <ChevronRightIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            {currentWeek.days.map((day) => {
              const active = day.date === selectedDay;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelectedDay(day.date)}
                  className={`flex flex-col items-center rounded-2xl py-2 text-xs transition-all duration-200 ${
                    active
                      ? "bg-navy text-white shadow-glow"
                      : "bg-slate-50 text-slate-600 hover:bg-indigo-50"
                  }`}
                >
                  <span className="text-[10px] opacity-70">{day.label}</span>
                  <span className="mt-0.5 font-bold">{day.date}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-indigo-50/70 px-3 py-2 text-xs text-navy">
            <span className="font-semibold">Nov {selectedDayInfo.date}:</span> {selectedDayInfo.note}
          </div>
        </div>

        {/* Top Classes Mini Cards */}
        <div className="bento-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Active Classes</h2>
            <Link href="/admin/classes" className="text-xs font-semibold text-brand hover:underline">
              All
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {classes.slice(0, 4).map((c) => (
              <Link
                key={c.id}
                href="/admin/classes"
                className="group rounded-2xl border border-slate-100 bg-slate-50/70 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-indigo-100 text-brand">
                    <VideoIcon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-600">
                    {c.zoom_link ? "Zoom" : "Room"}
                  </span>
                </div>
                <p className="mt-2 truncate text-xs font-bold text-ink">{c.name}</p>
                <p className="truncate text-[10px] text-slate-400">
                  {c.subjects?.length ?? 0} subjects
                </p>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Notices */}
        <div className="bento-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <MegaphoneIcon className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-bold text-ink">Notice Board</h2>
            </div>
            <Link href="/announcements" className="text-xs font-semibold text-brand hover:underline">
              Manage
            </Link>
          </div>
          <div className="space-y-2">
            {announcements.slice(0, 3).map((item) => (
              <div key={item.id} className="rounded-2xl bg-slate-50/80 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-ink">{item.title}</p>
                  <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-700">
                    {item.audience}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{item.body}</p>
              </div>
            ))}
            {!announcements.length && (
              <p className="text-xs text-slate-400">No notices posted yet.</p>
            )}
          </div>
        </div>

        {/* Live Activity Feed */}
        <div className="bento-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Activity</h2>
            <UsersIcon className="h-4 w-4 text-slate-400" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["all", "students", "teachers", "classes"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setActivityFilter(f)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                  activityFilter === f ? "bg-navy text-white" : "bg-slate-100 text-slate-500 hover:text-ink"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 pt-1">
            {activityItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50/70 px-3 py-2.5 transition hover:bg-indigo-50/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">{item.title}</p>
                  <p className="truncate text-[11px] text-slate-400">{item.meta}</p>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-navy ring-1 ring-slate-200/80">
                  {item.badge}
                </span>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
