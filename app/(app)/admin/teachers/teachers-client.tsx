"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { CalendarCheckIcon, ClockIcon, LinkIcon, PlusIcon, SparklesIcon, TrashIcon, UsersIcon } from "@/components/icons";
import { getTeacherTrack, getTeacherTrackLabel, type TeacherTrack } from "@/lib/teachers-meta";

interface TeacherItem {
  id: string;
  profile_id: string | null;
  full_name: string;
  department: string | null;
  designation?: string | null;
  teacher_type?: string | null;
  specialization?: string | null;
  cnic?: string | null;
  phone?: string | null;
  base_salary?: number | null;
}

interface ProfileItem {
  id: string;
  full_name: string | null;
  role: string;
}

interface TimetableItem {
  id: string;
  teacher_id: string | null;
  class_id: string;
  subject: string;
  day: string;
  start_time: string;
  classes?: { name?: string } | null;
  teachers?: { full_name?: string | null; teacher_type?: string | null; designation?: string | null; department?: string | null; specialization?: string | null } | null;
}

const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function TeachersDirectoryClient({
  teachers,
  timetable,
  teacherProfiles,
  isSampleFallback,
  addTeacherAction,
  linkProfileAction,
  deleteTeacherAction,
}: {
  teachers: TeacherItem[];
  timetable: TimetableItem[];
  teacherProfiles: ProfileItem[];
  isSampleFallback: boolean;
  addTeacherAction: (f: FormData) => Promise<void>;
  linkProfileAction: (f: FormData) => Promise<void>;
  deleteTeacherAction: (f: FormData) => Promise<void>;
}) {
  const [trackFilter, setTrackFilter] = useState<"all" | TeacherTrack>("all");
  const [search, setSearch] = useState("");

  const profileNameMap = useMemo(
    () => new Map(teacherProfiles.map((pr) => [pr.id, pr.full_name || "Teacher Account"])),
    [teacherProfiles]
  );

  const schedulesByTeacher = useMemo(() => {
    const map = new Map<string, TimetableItem[]>();
    for (const slot of timetable) {
      if (!slot.teacher_id) continue;
      const list = map.get(slot.teacher_id) ?? [];
      list.push(slot);
      map.set(slot.teacher_id, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => {
        const d = DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
        if (d !== 0) return d;
        return String(a.start_time).localeCompare(String(b.start_time));
      });
    }
    return map;
  }, [timetable]);

  const counts = useMemo(() => {
    let overall = 0;
    let specialized = 0;
    for (const t of teachers) {
      if (getTeacherTrack(t) === "specialized") specialized += 1;
      else overall += 1;
    }
    return { all: teachers.length, overall, specialized };
  }, [teachers]);

  const visibleTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((t) => {
      const track = getTeacherTrack(t);
      if (trackFilter !== "all" && track !== trackFilter) return false;
      if (!q) return true;
      const hay = `${t.full_name} ${t.department ?? ""} ${t.designation ?? ""} ${t.specialization ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [teachers, trackFilter, search]);

  const visibleTimetable = useMemo(() => {
    const allowedIds = new Set(visibleTeachers.map((t) => t.id));
    return timetable.filter((slot) => !slot.teacher_id || allowedIds.has(slot.teacher_id));
  }, [timetable, visibleTeachers]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Faculty &amp; Teachers</h1>
          <p className="text-xs text-slate-500">
            {isSampleFallback
              ? "Showing dummy Overall & Specialized teacher profiles with weekly schedules. Add a teacher or seed Supabase to manage live records."
              : "Manage Overall & Specialized faculty profiles, Teacher portal links, and weekly teaching schedules."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/teacher/schedule" className="btn-secondary !py-2 !text-xs">
            <ClockIcon className="h-4 w-4 text-brand" /> Full Daily Schedule
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
            <UsersIcon className="h-4 w-4 text-brand" />
            {teachers.length} teachers ({counts.overall} overall · {counts.specialized} specialized)
          </span>
        </div>
      </div>

      {/* Add New Teacher Profile */}
      <ActionForm action={addTeacherAction} successTitle="Teacher added" resetOnSuccess className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input name="name" required placeholder="Full name" className="inp" />
        <select name="teacher_type" defaultValue="overall" className="inp">
          <option value="overall">Overall / Class Teacher</option>
          <option value="specialized">Specialized Subject Teacher</option>
        </select>
        <input name="department" placeholder="Department (e.g. Science & Physics)" className="inp" />
        <input name="designation" placeholder="Designation (e.g. Physics Specialist)" className="inp" />
        <input name="specialization" placeholder="Specialization / Grade Wing" className="inp" />
        <input name="cnic" placeholder="CNIC (42201-xxxxxxx-x)" className="inp" />
        <input name="phone" placeholder="Phone (0300...)" className="inp" />
        <input name="base_salary" type="number" min="0" defaultValue="55000" placeholder="Monthly Salary (Rs.)" className="inp" />
        <select name="profile_id" className="inp sm:col-span-2 lg:col-span-3" defaultValue="">
          <option value="">Assign portal profile (optional)</option>
          {teacherProfiles.map((pr) => (
            <option key={pr.id} value={pr.id}>
              {pr.full_name || pr.id.slice(0, 8)}
            </option>
          ))}
        </select>
        <button className="btn">
          <PlusIcon className="h-4 w-4" /> Add teacher
        </button>
      </ActionForm>

      {/* Filter Bar: Overall vs Specialized + Search */}
      <div className="card flex flex-wrap items-center justify-between gap-3 !py-3.5">
        <div className="flex flex-wrap gap-2">
          {([
            { id: "all", label: `All Faculty (${counts.all})` },
            { id: "overall", label: `Overall Teachers (${counts.overall})` },
            { id: "specialized", label: `Specialized Teachers (${counts.specialized})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTrackFilter(tab.id)}
              className={`min-h-[42px] rounded-full px-4 py-2 text-xs font-semibold transition ${
                trackFilter === tab.id
                  ? "bg-navy text-white shadow-glow"
                  : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-navy"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search teacher, subject, specialization..."
          className="inp sm:!w-72"
        />
      </div>

      {/* Teacher Profile Cards with Personal Weekly Schedules */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleTeachers.map((x) => {
          const track = getTeacherTrack(x);
          const isSpec = track === "specialized";
          const initials = String(x.full_name ?? "T")
            .split(" ")
            .map((p: string) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
          const linkedLabel = x.profile_id ? profileNameMap.get(x.profile_id) ?? "Linked Portal User" : null;
          const mySlots = schedulesByTeacher.get(x.id) ?? [];

          return (
            <div key={x.id} className="bento-card flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-xs font-bold text-white shadow-sm ${
                        isSpec ? "from-brand to-indigo-500" : "from-emerald-500 to-teal-600"
                      }`}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{x.full_name}</p>
                      <p className="truncate text-xs text-slate-500">{x.designation || x.department || "Faculty"}</p>
                    </div>
                  </div>
                  {!isSampleFallback && (
                    <ActionForm
                      action={deleteTeacherAction}
                      confirmTitle="Delete teacher?"
                      confirmText={`Remove ${x.full_name} from faculty records?`}
                      confirmButtonText="Yes, delete"
                      danger
                      successTitle="Teacher removed"
                    >
                      <input type="hidden" name="id" value={x.id} />
                      <button className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white">
                        <TrashIcon className="h-3.5 w-3.5" /> Delete
                      </button>
                    </ActionForm>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isSpec ? "bg-indigo-50 text-brand" : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    <SparklesIcon className="h-3 w-3" />
                    {getTeacherTrackLabel(track)}
                  </span>
                  {x.department && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {x.department}
                    </span>
                  )}
                </div>

                {x.specialization && (
                  <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span className="font-semibold text-navy">Focus:</span> {x.specialization}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Phone: {x.phone || "On Record"}</span>
                  <span>{mySlots.length} weekly slots</span>
                </div>

                {/* Personal Time Schedule Preview */}
                <div className="space-y-1.5 border-t border-slate-100 pt-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <ClockIcon className="h-3 w-3 text-brand" /> Time Schedule
                    </span>
                    <Link
                      href={`/teacher/schedule?teacher=${encodeURIComponent(x.id)}`}
                      className="text-brand hover:underline"
                    >
                      Open full →
                    </Link>
                  </div>
                  {mySlots.length > 0 ? (
                    <div className="space-y-1">
                      {mySlots.slice(0, 3).map((slot) => (
                        <div
                          key={slot.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-slate-50/90 px-2.5 py-1.5 text-[11px]"
                        >
                          <span className="truncate font-medium text-ink">
                            {slot.classes?.name ? `${slot.classes.name} · ` : ""}
                            {slot.subject}
                          </span>
                          <span className="shrink-0 rounded-full bg-navy px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                            {slot.day} {String(slot.start_time).slice(0, 5)}
                          </span>
                        </div>
                      ))}
                      {mySlots.length > 3 && (
                        <p className="text-[10px] font-semibold text-brand">
                          +{mySlots.length - 3} more period(s) in weekly schedule
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">No timetable slots assigned yet.</p>
                  )}
                </div>
              </div>

              {!isSampleFallback ? (
                <ActionForm
                  action={linkProfileAction}
                  successTitle="Faculty account updated"
                  resetOnSuccess={false}
                  className="flex items-center gap-2 border-t border-slate-100 pt-2.5"
                >
                  <input type="hidden" name="id" value={x.id} />
                  <LinkIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <select name="profile_id" defaultValue={x.profile_id ?? ""} className="inp !py-1.5 !text-xs">
                    <option value="">Unassigned profile</option>
                    {teacherProfiles.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.full_name || pr.id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn-secondary shrink-0 !px-2.5 !py-1.5 !text-xs">
                    {linkedLabel ? "Saved" : "Link"}
                  </button>
                </ActionForm>
              ) : (
                <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <LinkIcon className="h-3.5 w-3.5 text-slate-400" />
                    {linkedLabel ? `Portal: ${linkedLabel}` : "Dummy Faculty Profile"}
                  </span>
                  <span className="font-semibold text-navy">
                    Rs. {Number(x.base_salary ?? 55000).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Combined Weekly Timetable Matrix */}
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
            <CalendarCheckIcon className="h-4 w-4 text-brand" />
            Weekly Faculty Timetable ({trackFilter === "all" ? "Overall & Specialized" : getTeacherTrackLabel(trackFilter)})
          </h2>
          <span className="text-xs text-slate-400">{visibleTimetable.length} scheduled sessions</span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {visibleTimetable.map((slot) => {
            const tchObj = teachers.find((t) => t.id === slot.teacher_id) ?? slot.teachers;
            const slotTrack = getTeacherTrack(tchObj);
            return (
              <div key={slot.id} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="rounded-full bg-navy px-2 py-0.5 text-white">{slot.day}</span>
                  <span className="text-slate-500 tabular-nums">{String(slot.start_time).slice(0, 5)}</span>
                </div>
                <p className="mt-2 truncate text-xs font-bold text-ink">{slot.subject}</p>
                <p className="truncate text-[11px] text-brand">{slot.classes?.name}</p>
                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <p className="truncate text-[11px] text-slate-500">
                    {slot.teachers?.full_name ?? tchObj?.full_name ?? "Faculty"}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                      slotTrack === "specialized" ? "bg-indigo-100 text-brand" : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {slotTrack === "specialized" ? "Spec" : "Overall"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
