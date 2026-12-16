"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PieChartCard, type PieSlice } from "@/components/pie-chart";
import { CalendarCheckIcon, ClockIcon, SparklesIcon, UsersIcon } from "@/components/icons";
import { getTeacherTrack, getTeacherTrackLabel, type TeacherTrack } from "@/lib/teachers-meta";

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
  classes?: { name?: string } | null;
  teachers?: {
    full_name?: string;
    department?: string | null;
    designation?: string | null;
    teacher_type?: string | null;
    specialization?: string | null;
  } | null;
}

interface TeacherOption {
  id: string;
  full_name: string;
  department?: string | null;
  designation?: string | null;
  teacher_type?: string | null;
  specialization?: string | null;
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
  defaultDay,
}: {
  slots: ScheduleSlot[];
  teachers: TeacherOption[];
  defaultTeacherId?: string;
  defaultDay?: string;
}) {
  const [selectedDay, setSelectedDay] = useState<string>(() => defaultDay || getTodayShortDay());
  const [selectedTrack, setSelectedTrack] = useState<"all" | TeacherTrack>("all");
  const [selectedTeacher, setSelectedTeacher] = useState<string>(defaultTeacherId || "all");

  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);

  const getSlotTeacher = (slot: ScheduleSlot) => {
    return (slot.teacher_id ? teacherMap.get(slot.teacher_id) : undefined) ?? slot.teachers ?? undefined;
  };

  const trackCounts = useMemo(() => {
    let overall = 0;
    let specialized = 0;
    for (const t of teachers) {
      if (getTeacherTrack(t) === "specialized") specialized += 1;
      else overall += 1;
    }
    return { all: teachers.length, overall, specialized };
  }, [teachers]);

  const trackFilteredTeachers = useMemo(() => {
    if (selectedTrack === "all") return teachers;
    return teachers.filter((t) => getTeacherTrack(t) === selectedTrack);
  }, [teachers, selectedTrack]);

  const filteredSlots = useMemo(() => {
    return slots
      .filter((slot) => {
        if (selectedDay !== "all" && slot.day !== selectedDay) return false;
        const tch = getSlotTeacher(slot);
        if (selectedTrack !== "all" && getTeacherTrack(tch) !== selectedTrack) return false;
        if (selectedTeacher !== "all" && slot.teacher_id !== selectedTeacher) return false;
        return true;
      })
      .sort((a, b) => {
        const dayOrder = DAYS.indexOf(a.day as (typeof DAYS)[number]) - DAYS.indexOf(b.day as (typeof DAYS)[number]);
        if (selectedDay === "all" && dayOrder !== 0) return dayOrder;
        return String(a.start_time).localeCompare(String(b.start_time));
      });
  }, [slots, selectedDay, selectedTrack, selectedTeacher, teacherMap]);

  const trackPieSlices = useMemo<PieSlice[]>(() => {
    let overallPeriods = 0;
    let specializedPeriods = 0;
    for (const slot of slots) {
      if (selectedDay !== "all" && slot.day !== selectedDay) continue;
      if (selectedTeacher !== "all" && slot.teacher_id !== selectedTeacher) continue;
      if (getTeacherTrack(getSlotTeacher(slot)) === "specialized") specializedPeriods += 1;
      else overallPeriods += 1;
    }
    return [
      { id: "overall", label: "Overall Teachers", value: overallPeriods, color: "#10B981", displayValue: `${overallPeriods} periods` },
      { id: "specialized", label: "Specialized Teachers", value: specializedPeriods, color: "#2563EB", displayValue: `${specializedPeriods} periods` },
    ];
  }, [slots, selectedDay, selectedTeacher, teacherMap]);

  const dayPieSlices = useMemo<PieSlice[]>(() => {
    return DAYS.map((d, idx) => {
      const count = slots.filter((slot) => {
        if (slot.day !== d) return false;
        if (selectedTrack !== "all" && getTeacherTrack(getSlotTeacher(slot)) !== selectedTrack) return false;
        if (selectedTeacher !== "all" && slot.teacher_id !== selectedTeacher) return false;
        return true;
      }).length;
      return {
        id: d,
        label: DAY_FULL[d],
        value: count,
        color: PALETTE[idx % PALETTE.length],
        displayValue: `${count} classes`,
      };
    });
  }, [slots, selectedTrack, selectedTeacher, teacherMap]);

  const teacherPieSlices = useMemo<PieSlice[]>(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const slot of slots) {
      if (selectedDay !== "all" && slot.day !== selectedDay) continue;
      const tch = getSlotTeacher(slot);
      if (selectedTrack !== "all" && getTeacherTrack(tch) !== selectedTrack) continue;
      const tid = slot.teacher_id || "unassigned";
      const tname = tch?.full_name || "Unassigned";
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
  }, [slots, selectedDay, selectedTrack, teacherMap]);

  const overallProfiles = useMemo(
    () => teachers.filter((t) => getTeacherTrack(t) === "overall"),
    [teachers]
  );
  const specializedProfiles = useMemo(
    () => teachers.filter((t) => getTeacherTrack(t) === "specialized"),
    [teachers]
  );

  const slotsByTeacherId = useMemo(() => {
    const map = new Map<string, ScheduleSlot[]>();
    for (const slot of slots) {
      if (!slot.teacher_id) continue;
      const arr = map.get(slot.teacher_id) ?? [];
      arr.push(slot);
      map.set(slot.teacher_id, arr);
    }
    for (const [, arr] of map) {
      arr.sort((a, b) => {
        const d = DAYS.indexOf(a.day as (typeof DAYS)[number]) - DAYS.indexOf(b.day as (typeof DAYS)[number]);
        if (d !== 0) return d;
        return String(a.start_time).localeCompare(String(b.start_time));
      });
    }
    return map;
  }, [slots]);

  function handleTrackSelect(nextTrack: "all" | TeacherTrack) {
    setSelectedTrack(nextTrack);
    if (selectedTeacher !== "all" && nextTrack !== "all") {
      const current = teacherMap.get(selectedTeacher);
      if (current && getTeacherTrack(current) !== nextTrack) {
        setSelectedTeacher("all");
      }
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Daily &amp; Weekly Teacher Schedules
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View campus periods for Overall Class Teachers and Subject-Specialized Faculty across Monday–Saturday.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/admin/teachers" className="btn-secondary">
            <UsersIcon className="h-4 w-4" /> Teacher Profiles
          </Link>
          <Link href="/admin/timetable" className="btn-secondary">
            <ClockIcon className="h-4 w-4" /> Edit Timetable
          </Link>
        </div>
      </div>

      {/* Category, Weekday & Teacher Filter Bar */}
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap gap-2">
            {([
              { id: "all", label: `All Faculty (${trackCounts.all})` },
              { id: "overall", label: `Overall Teachers (${trackCounts.overall})` },
              { id: "specialized", label: `Specialized Teachers (${trackCounts.specialized})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTrackSelect(tab.id)}
                className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                  selectedTrack === tab.id
                    ? "bg-brand text-white shadow-glow"
                    : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-navy"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={selectedTeacher}
            onChange={(e) => setSelectedTeacher(e.target.value)}
            aria-label="Filter by teacher"
            className="inp sm:!w-72"
          >
            <option value="all">
              All {selectedTrack === "all" ? "Faculty" : getTeacherTrackLabel(selectedTrack)} ({trackFilteredTeachers.length})
            </option>
            {trackFilteredTeachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name} — {getTeacherTrack(t) === "specialized" ? "Specialized" : "Overall"}
              </option>
            ))}
          </select>
        </div>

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
                ? "bg-navy text-white shadow-glow"
                : "bg-slate-100 text-slate-700 hover:bg-blue-50"
            }`}
          >
            Full Week
          </button>
        </div>
      </div>

      {/* Pie Charts */}
      <div className="grid gap-5 lg:grid-cols-3">
        <PieChartCard
          title="Overall vs Specialized Split"
          subtitle={selectedDay === "all" ? "Full-week teaching share" : `${DAY_FULL[selectedDay] ?? selectedDay} share`}
          slices={trackPieSlices}
        />
        <PieChartCard
          title="Weekly Classes Breakdown"
          subtitle={selectedTeacher === "all" ? "Periods across Monday–Saturday" : "Selected teacher weekly load"}
          slices={dayPieSlices}
        />
        <PieChartCard
          title={selectedDay === "all" ? "Periods by Teacher (Week)" : `${DAY_FULL[selectedDay] ?? selectedDay} Load by Teacher`}
          subtitle="Sessions assigned per faculty member"
          slices={teacherPieSlices}
          emptyLabel="No classes scheduled for this filter"
        />
      </div>

      {/* Filtered Period Schedule Grid */}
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
          {filteredSlots.map((slot) => {
            const tch = getSlotTeacher(slot);
            const track = getTeacherTrack(tch);
            const isSpec = track === "specialized";
            return (
              <div
                key={slot.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition hover:border-blue-200 hover:bg-white"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-navy px-3 py-1 text-xs font-bold text-gold tabular-nums">
                      {slot.day} · {String(slot.start_time).slice(0, 5)}
                    </span>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-brand">
                      {slot.classes?.name ?? "Class"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        isSpec ? "bg-indigo-100 text-brand" : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      <SparklesIcon className="h-3 w-3" />
                      {isSpec ? "Specialized" : "Overall"}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-ink">{slot.subject}</h3>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                    <UsersIcon className="h-4 w-4 text-slate-400" />
                    <span>{tch?.full_name ?? "Assigned Faculty"}</span>
                  </p>
                  {(tch?.specialization || tch?.designation) && (
                    <p className="mt-1 text-xs text-slate-500">
                      {tch.specialization || tch.designation}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href={`/teacher/attendance?class=${slot.class_id}`}
                    className="btn-secondary flex-1"
                  >
                    <CalendarCheckIcon className="h-4 w-4" /> Mark Attendance
                  </Link>
                </div>
              </div>
            );
          })}

          {!filteredSlots.length && (
            <div className="col-span-full py-10 text-center text-sm text-slate-400">
              No teacher classes scheduled for this filter.
            </div>
          )}
        </div>
      </div>

      {/* Organized Profiles & Schedules Directory: Overall vs Specialized Teachers */}
      <div className="grid gap-5 lg:grid-cols-2">
        {(
          [
            {
              key: "overall" as const,
              title: "Overall Teachers — Weekly Time Schedules",
              subtitle: "Homeroom & multi-subject Primary/Middle faculty",
              badgeClass: "bg-emerald-50 text-emerald-700",
              items: overallProfiles,
            },
            {
              key: "specialized" as const,
              title: "Specialized Teachers — Weekly Time Schedules",
              subtitle: "Subject specialists & BISE practical lab instructors",
              badgeClass: "bg-indigo-50 text-brand",
              items: specializedProfiles,
            },
          ] as const
        ).map((group) => (
          <div key={group.key} className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-ink">{group.title}</h2>
                <p className="text-xs text-slate-500">{group.subtitle}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${group.badgeClass}`}>
                {group.items.length} teachers
              </span>
            </div>

            <div className="space-y-3">
              {group.items.map((tch) => {
                const myPeriods = slotsByTeacherId.get(tch.id) ?? [];
                return (
                  <div
                    key={tch.id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-ink">{tch.full_name}</p>
                        <p className="text-xs text-slate-500">
                          {tch.designation || tch.department || "Faculty"}
                          {tch.specialization ? ` · ${tch.specialization}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTrack(group.key);
                          setSelectedDay("all");
                          setSelectedTeacher(tch.id);
                        }}
                        className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand ring-1 ring-slate-200 transition hover:bg-navy hover:text-white"
                      >
                        Filter ({myPeriods.length})
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {myPeriods.map((slot) => (
                        <span
                          key={slot.id}
                          className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1 text-[11px] font-medium text-ink ring-1 ring-slate-200/80"
                        >
                          <strong className="text-navy tabular-nums">
                            {slot.day} {String(slot.start_time).slice(0, 5)}
                          </strong>
                          <span>· {slot.classes?.name ?? "Class"}</span>
                          <span className="text-slate-400">({slot.subject})</span>
                        </span>
                      ))}
                      {!myPeriods.length && (
                        <span className="text-xs text-slate-400">No periods scheduled</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
