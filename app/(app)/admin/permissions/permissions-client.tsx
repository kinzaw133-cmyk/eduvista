"use client";

import { useState } from "react";
import { ShieldCheckIcon } from "@/components/icons";
import { alertError, toastSuccess } from "@/lib/swal";

export type RoleKey = "admin" | "teacher" | "student" | "parent";

export interface AuditEntry {
  id: string;
  actor: string;
  detail: string;
  time: string;
}

interface RoleMeta {
  key: RoleKey;
  title: string;
  subtitle: string;
  members: string;
}

interface PermissionCategory {
  id: string;
  title: string;
  items: Array<{ id: string; label: string }>;
}

const ROLES: RoleMeta[] = [
  { key: "admin", title: "Admin / Principal", subtitle: "Full campus access, faculty, fees & permissions", members: "1 principal" },
  { key: "teacher", title: "Teacher", subtitle: "Marks daily attendance and publishes assignments", members: "Faculty portal" },
  { key: "student", title: "Student", subtitle: "Views own attendance, results, fees & timetable", members: "Student portal" },
  { key: "parent", title: "Parent", subtitle: "Tracks child attendance, fees & results", members: "Guardian portal" },
];

const CATEGORIES: PermissionCategory[] = [
  {
    id: "users",
    title: "Users & Faculty",
    items: [
      { id: "users.view", label: "View faculty directory" },
      { id: "users.add", label: "Add & invite teachers" },
      { id: "users.remove", label: "Remove faculty records" },
    ],
  },
  {
    id: "classes",
    title: "Classes & Timetable",
    items: [
      { id: "classes.view", label: "View classes & subjects" },
      { id: "classes.edit", label: "Create classes & subjects" },
      { id: "classes.timetable", label: "Manage timetables & schedules" },
    ],
  },
  {
    id: "students",
    title: "Students & Fees",
    items: [
      { id: "students.view", label: "View student profiles" },
      { id: "students.enroll", label: "Enroll new students" },
      { id: "students.fees", label: "Record fee payments" },
    ],
  },
  {
    id: "academics",
    title: "Attendance & Results",
    items: [
      { id: "academics.attendance", label: "Mark daily attendance" },
      { id: "academics.assignments", label: "Publish assignments" },
      { id: "academics.results", label: "View & publish grades" },
    ],
  },
];

const INITIAL_GRANTS: Record<RoleKey, Record<string, boolean>> = {
  admin: {
    "users.view": true, "users.add": true, "users.remove": true,
    "classes.view": true, "classes.edit": true, "classes.timetable": true,
    "students.view": true, "students.enroll": true, "students.fees": true,
    "academics.attendance": true, "academics.assignments": true, "academics.results": true,
  },
  teacher: {
    "users.view": true, "users.add": false, "users.remove": false,
    "classes.view": true, "classes.edit": false, "classes.timetable": true,
    "students.view": true, "students.enroll": false, "students.fees": false,
    "academics.attendance": true, "academics.assignments": true, "academics.results": true,
  },
  student: {
    "users.view": false, "users.add": false, "users.remove": false,
    "classes.view": true, "classes.edit": false, "classes.timetable": false,
    "students.view": false, "students.enroll": false, "students.fees": false,
    "academics.attendance": false, "academics.assignments": false, "academics.results": true,
  },
  parent: {
    "users.view": false, "users.add": false, "users.remove": false,
    "classes.view": true, "classes.edit": false, "classes.timetable": false,
    "students.view": false, "students.enroll": false, "students.fees": false,
    "academics.attendance": false, "academics.assignments": false, "academics.results": true,
  },
};

export function PermissionsClient({
  teacherCount,
  studentCount,
  initialGrants,
  initialAuditLogs,
  persistenceReady = true,
}: {
  teacherCount: number;
  studentCount: number;
  initialGrants?: Record<RoleKey, Record<string, boolean>>;
  initialAuditLogs?: AuditEntry[];
  persistenceReady?: boolean;
}) {
  const [selectedRole, setSelectedRole] = useState<RoleKey>("admin");
  const [grants, setGrants] = useState(initialGrants ?? INITIAL_GRANTS);
  const [saving, setSaving] = useState(false);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(
    initialAuditLogs ?? [
      { id: "log-1", actor: "Principal", detail: "Enabled 'Mark daily attendance' for Teacher", time: "Today, 09:40 AM" },
      { id: "log-2", actor: "Principal", detail: "Restricted 'Record fee payments' to Admin only", time: "Today, 09:15 AM" },
      { id: "log-3", actor: "Principal", detail: "Enabled 'Manage timetables & schedules' for Teacher", time: "Yesterday, 04:20 PM" },
      { id: "log-4", actor: "Principal", detail: "Enabled 'View & publish grades' for Student & Parent", time: "Nov 28, 11:05 AM" },
      { id: "log-5", actor: "System", detail: "Initialized campus RLS role baseline policies", time: "Nov 25, 08:30 AM" },
    ]
  );

  const totalPerms = CATEGORIES.reduce((sum, c) => sum + c.items.length, 0);
  const activeRoleMeta = ROLES.find((r) => r.key === selectedRole)!;
  const activeGrants = grants[selectedRole];

  function countEnabled(role: RoleKey) {
    return Object.values(grants[role]).filter(Boolean).length;
  }

  async function persistUpdate(
    role: RoleKey,
    nextRoleGrants: Record<string, boolean>,
    detail: string,
    title: string,
    subtitle: string
  ) {
    setSaving(true);
    try {
      const res = await fetch("/api/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, grants: nextRoleGrants, detail }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof payload?.error === "string" ? payload.error : "Could not save permissions");
      }
      await toastSuccess(title, payload?.persisted === false ? `${subtitle} (preview only — run schema.sql)` : subtitle);
    } catch (err) {
      await alertError("Save failed", err instanceof Error ? err.message : "Could not persist permission update.");
    } finally {
      setSaving(false);
    }
  }

  function togglePerm(permId: string, label: string) {
    const nextValue = !activeGrants[permId];
    const nextRoleGrants = { ...activeGrants, [permId]: nextValue };
    const detail = `${nextValue ? "Granted" : "Revoked"} '${label}' for ${activeRoleMeta.title}`;
    setGrants((prev) => ({
      ...prev,
      [selectedRole]: nextRoleGrants,
    }));
    setAuditLog((prev) => [
      {
        id: `log-${Date.now()}`,
        actor: "Admin",
        detail,
        time: "Just now",
      },
      ...prev.slice(0, 11),
    ]);
    void persistUpdate(
      selectedRole,
      nextRoleGrants,
      detail,
      nextValue ? "Permission granted" : "Permission revoked",
      `${label} (${activeRoleMeta.title})`
    );
  }

  function toggleCategoryAll(cat: PermissionCategory) {
    const allOn = cat.items.every((item) => activeGrants[item.id]);
    const targetVal = !allOn;
    const nextRoleGrants = { ...activeGrants };
    for (const item of cat.items) nextRoleGrants[item.id] = targetVal;
    const detail = `${targetVal ? "Allowed all" : "Revoked all"} in ${cat.title} for ${activeRoleMeta.title}`;

    setGrants((prev) => ({ ...prev, [selectedRole]: nextRoleGrants }));
    setAuditLog((prev) => [
      {
        id: `log-${Date.now()}`,
        actor: "Admin",
        detail,
        time: "Just now",
      },
      ...prev.slice(0, 11),
    ]);
    void persistUpdate(
      selectedRole,
      nextRoleGrants,
      detail,
      targetVal ? "Category allowed" : "Category revoked",
      `${cat.title} for ${activeRoleMeta.title}`
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Roles & permissions</h1>
          <p className="text-xs text-slate-500">
            {persistenceReady
              ? "Configure and persist role capabilities across EduVista."
              : "Preview mode: run updated supabase/schema.sql to persist toggles in Supabase."}
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
          <ShieldCheckIcon className="h-4 w-4 text-brand" />
          {saving ? "Saving..." : `${countEnabled(selectedRole)} of ${totalPerms} permissions active`}
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[310px_1fr]">
        {/* Role List */}
        <div className="space-y-3">
          {ROLES.map((role) => {
            const active = role.key === selectedRole;
            const enabled = countEnabled(role.key);
            const dynamicMembers =
              role.key === "teacher"
                ? `${teacherCount} teachers`
                : role.key === "student"
                  ? `${studentCount} students`
                  : role.members;
            return (
              <button
                key={role.key}
                type="button"
                onClick={() => setSelectedRole(role.key)}
                className={`w-full rounded-3xl p-4 text-left transition-all duration-300 ${
                  active
                    ? "bg-gradient-to-r from-[#0B1F44] to-[#1D4ED8] text-white shadow-glow"
                    : "border border-slate-200/80 bg-white text-ink shadow-bento hover:-translate-y-0.5 hover:border-blue-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{role.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      active ? "bg-white/15 text-gold" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {enabled} of {totalPerms}
                  </span>
                </div>
                <p className={`mt-1 text-xs ${active ? "text-indigo-100/75" : "text-slate-400"}`}>
                  {role.subtitle}
                </p>
                <p className={`mt-2.5 text-[11px] font-medium ${active ? "text-indigo-200" : "text-slate-500"}`}>
                  {dynamicMembers}
                </p>
              </button>
            );
          })}
        </div>

        {/* Permission Matrix */}
        <div className="card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-ink">{activeRoleMeta.title}</h2>
              <p className="text-xs text-slate-400">{activeRoleMeta.subtitle}</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-brand">
              {countEnabled(selectedRole)} / {totalPerms} enabled
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {CATEGORIES.map((cat) => {
              const catEnabled = cat.items.filter((i) => activeGrants[i.id]).length;
              const allOn = catEnabled === cat.items.length;
              return (
                <div key={cat.id} className="rounded-2xl border border-slate-200/70 bg-slate-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-ink">{cat.title}</span>
                      <span className="text-[11px] text-slate-400">
                        {catEnabled}/{cat.items.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCategoryAll(cat)}
                      className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-navy ring-1 ring-slate-200 transition hover:bg-navy hover:text-white"
                    >
                      {allOn ? "Revoke all" : "Allow all"}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {cat.items.map((item) => {
                      const on = Boolean(activeGrants[item.id]);
                      return (
                        <div key={item.id} className="flex items-center justify-between gap-3">
                          <span className="text-xs text-slate-600">{item.label}</span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={on}
                            onClick={() => togglePerm(item.id, item.label)}
                            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
                              on ? "bg-navy" : "bg-slate-300"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                on ? "left-[22px]" : "left-0.5"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Audit Log */}
      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink">Audit log</h2>
          <span className="text-xs text-slate-400">Every permission update is tracked</span>
        </div>
        <div className="divide-y divide-slate-100">
          {auditLog.map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-100 text-[10px] font-bold text-brand">
                  A
                </span>
                <span className="text-slate-600">
                  <strong className="text-ink">{entry.actor}</strong> {entry.detail}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">{entry.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
