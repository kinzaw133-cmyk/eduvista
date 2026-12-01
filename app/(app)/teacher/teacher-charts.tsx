"use client";

import { useState } from "react";

export function TeacherAnalytics({
  attendance,
  assignments,
  classes,
}: {
  attendance: Array<{ status: string }>;
  assignments: Array<{ class_id: string; classes?: { name?: string } | Array<{ name?: string }> | null }>;
  classes: Array<{ id: string; name: string }>;
}) {
  const [selectedClass, setSelectedClass] = useState<string>("all");

  const present = attendance.filter((a) => a.status === "present").length;
  const late = attendance.filter((a) => a.status === "late").length;
  const absent = attendance.filter((a) => a.status === "absent").length;
  const total = Math.max(attendance.length, 1);

  const metrics = [
    { label: "Present", count: present, pct: Math.round((present / total) * 100), color: "from-emerald-500 to-teal-400" },
    { label: "Late", count: late, pct: Math.round((late / total) * 100), color: "from-amber-500 to-gold" },
    { label: "Absent", count: absent, pct: Math.round((absent / total) * 100), color: "from-rose-500 to-pink-400" },
  ];

  const classBars = classes.slice(0, 6).map((c) => {
    const count = assignments.filter((a) => a.class_id === c.id).length;
    return { id: c.id, name: c.name, count };
  });
  const maxAsg = Math.max(...classBars.map((b) => b.count), 1);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="bento-card space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-ink">Attendance Overview</h2>
            <p className="text-xs text-slate-400">{attendance.length} recorded entries</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 tabular-nums">
            {metrics[0].pct}% Present
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          {metrics.map((m) => (
            <div key={m.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-ink">{m.label}</span>
                <span className="text-slate-500 tabular-nums">
                  {m.count} ({m.pct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${m.color} transition-all duration-500`}
                  style={{ width: `${Math.max(4, m.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bento-card space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-ink">Assignments by Class</h2>
            <p className="text-xs text-slate-400">Click a bar to highlight</p>
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-brand tabular-nums">
            {assignments.length} total
          </span>
        </div>

        <div className="flex h-28 items-end justify-between gap-2 pt-2">
          {classBars.map((bar) => {
            const pct = Math.max(18, Math.round((bar.count / maxAsg) * 100));
            const active = selectedClass === bar.id;
            return (
              <button
                key={bar.id}
                type="button"
                onClick={() => setSelectedClass(active ? "all" : bar.id)}
                className="group flex flex-1 flex-col items-center gap-1.5"
              >
                <span className="text-[10px] font-bold text-navy tabular-nums">{bar.count}</span>
                <div className="flex h-16 w-full items-end justify-center">
                  <div
                    className={`w-6 rounded-full transition-all duration-300 ${
                      active
                        ? "bg-gradient-to-t from-navy to-brand shadow-glow"
                        : "bg-blue-100 group-hover:bg-blue-200"
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="truncate text-[10px] font-medium text-slate-500">{bar.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
