"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PieChartCard, type PieSlice } from "@/components/pie-chart";
import { CalendarCheckIcon, ClockIcon, UsersIcon, VideoIcon } from "@/components/icons";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DAY_FULL: Record<string, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
};

const PALETTE = ["#2563EB", "#10B981", "#F59E0B", "#8B5CF6", "#0EA5E9", "#EC4899"];

interface ScheduleSlot {
  id: string;
  teacher_id: string | null;
  class_id: string;
  subject: string;
  day: string;
  start_time: string;
  classes?: { name?: string; zoom_link?: string | null } | null;
  teachers?: { full_name?: string; department?: string | null } | null;
}

interface TeacherOption {
  id: string;
  full_name: string;
  department?: string | null;
}

function getTodayShortDay(): (typeof DAYS)[number] {
  const idx = new Date().getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  if (idx >= 1 && idx <= 6) return DAYS[idx - 1];
  return "Mon";
}

export function TeacherScheduleClient({
  slots,
  teachers,
  defaultTeacherId,
}: {
  slots: ScheduleSlot[];
  teachers: TeacherOption[];
  defaultTeacherId?: string;
}) {
  const [selectedDay, setSelectedDay] = useState<string>(() => getTodayShortDay());
  const [selectedTeacher, setSelectedTeacher] = useState<string>(defaultTeacherId || "all");

  const filteredSlots = useMemo(() => {
    return slots
      .filter((slot) => {
        if (selectedDay !== "all" && slot.day !== selectedDay) return false;
        if (selectedTeacher !== "all" && slot.teacher_id !== selectedTeacher) return false;
        return true;
      })
      .sort((a, b) => {
        const dayOrder = DAYS.indexOf(a.day as (typeof DAYS)[number]) - DAYS.indexOf(b.day as (typeof DAYS)[number]);
        if (selectedDay === "all" && dayOrder !== 0) return dayOrder;
        return String(a.start_time).localeCompare(String(b.start_time));
      });
  }, [slots, selectedDay, selectedTeacher]);

  const dayPieSlices = useMemo<PieSlice[]>(() => {
    return DAYS.map((d, idx) => {
      const count = slots.filter(
        (slot) => slot.day === d && (selectedTeacher === "all" || slot.teacher_id === selectedTeacher)
      ).length;
      return {
        id: d,
        label: DAY_FULL[d],
        value: count,
        color: PALETTE[idx % PALETTE.length],
        displayValue: `${count} classes`,
      };
    });
  }, [slots, selectedTeacher]);

  const teacherPieSlices = useMemo<PieSlice[]>(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const slot of slots) {
      if (selectedDay !== "all" && slot.day !== selectedDay) continue;
      const tid = slot.teacher_id || "unassigned";
      const tname = slot.teachers?.full_name || "Unassigned";
      const cur = counts.get(tid) ?? { name: tname, count: 0 };
      cur.count += 1;
      counts.set(tid, cur);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 6)
      .map(([id, item], idx) => ({
        id,
        label: item.name,
        value: item.count,
        color: PALETTE[idx % PALETTE.length],
        displayValue: `${item.count} periods`,
      }));
  }, [slots, selectedDay]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Daily Schedule of Teachers&apos; Classes
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse daily teaching periods by weekday and faculty member, join Zoom rooms, or jump straight to class attendance.
          </p>
        </div>

        <Link href="/admin/timetable" className="btn-secondary">
          <ClockIcon className="h-4 w-4" /> Edit Campus Timetable
        </Link>
      </div>

      {/* Day & Teacher Filter Bar */}
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                  selectedDay === day
                    ? "bg-navy text-white shadow-glow"
                    : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-navy"
                }`}
              >
                {DAY_FULL[day]}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelectedDay("all")}
              className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                selectedDay === "all"
                  ? "bg-brand text-white shadow-glow"
                  : "bg-slate-100 text-slate-700 hover:bg-blue-50"
              }`}
            >
              Full Week
            </button>
          </div>

          <select
            value={selectedTeacher}
            onChange={(e) => setSelectedTeacher(e.target.value)}
            aria-label="Filter by teacher"
            className="inp sm:!w-64"
          >
            <option value="all">All Teachers ({teachers.length})</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name} {t.department ? `(${t.department})` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Pie Charts */}
      <div className="grid gap-5 md:grid-cols-2">
        <PieChartCard
          title="Weekly Classes Breakdown"
          subtitle={selectedTeacher === "all" ? "All faculty periods per day" : "Selected teacher weekly load"}
          slices={dayPieSlices}
        />
        <PieChartCard
          title={selectedDay === "all" ? "Periods by Teacher (Week)" : `${DAY_FULL[selectedDay] ?? selectedDay} Load by Teacher`}
          subtitle="Class sessions assigned per teacher"
          slices={teacherPieSlices}
          emptyLabel="No classes scheduled for this filter"
        />
      </div>

      {/* Daily Class Periods List */}
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <ClockIcon className="h-5 w-5 text-brand" />
            {selectedDay === "all" ? "All Weekly Teacher Classes" : `${DAY_FULL[selectedDay] ?? selectedDay} Class Schedule`}
          </h2>
          <span className="rounded-full bg-indigo-50 px-3.5 py-1 text-sm font-bold text-brand">
            {filteredSlots.length} {filteredSlots.length === 1 ? "period" : "periods"}
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {filteredSlots.map((slot) => (
            <div
              key={slot.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition hover:border-blue-200 hover:bg-white"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-navy px-3 py-1 text-xs font-bold text-gold tabular-nums">
                      {slot.day} · {String(slot.start_time).slice(0, 5)}
                    </span>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-brand">
                      {slot.classes?.name ?? "Class"}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-ink">{slot.subject}</h3>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-600">
                    <UsersIcon className="h-4 w-4 text-slate-400" />
                    <span>{slot.teachers?.full_name ?? "Assigned Faculty"}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href={`/teacher/attendance?class=${slot.class_id}`}
                  className="btn-secondary flex-1"
                >
                  <CalendarCheckIcon className="h-4 w-4" /> Mark Attendance
                </Link>
                {slot.classes?.zoom_link && (
                  <a
                    href={slot.classes.zoom_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-lime"
                  >
                    <VideoIcon className="h-4 w-4" /> Join Zoom
                  </a>
                )}
              </div>
            </div>
          ))}

          {!filteredSlots.length && (
            <div className="col-span-full py-10 text-center text-sm text-slate-400">
              No teacher classes scheduled for this selection.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
