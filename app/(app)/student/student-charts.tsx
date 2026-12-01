"use client";

import { useState } from "react";

export function StudentCharts({
  results,
  attendance,
}: {
  results: Array<{ id: string; subject: string; marks: number; total: number }>;
  attendance: Array<{ status: string }>;
}) {
  const [activeSubject, setActiveSubject] = useState<string>(results[0]?.id ?? "");

  const present = attendance.filter((a) => a.status === "present").length;
  const late = attendance.filter((a) => a.status === "late").length;
  const absent = attendance.filter((a) => a.status === "absent").length;
  const totalAtt = Math.max(attendance.length, 1);

  const avgPct = results.length
    ? Math.round(
        results.reduce((sum, r) => sum + (Number(r.total) > 0 ? (Number(r.marks) / Number(r.total)) * 100 : 0), 0) /
          results.length
      )
    : 0;

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="bento-card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-ink">Subject Performance Graph</h2>
            <p className="text-xs text-slate-400">Hover or tap any subject bar</p>
          </div>
          <span className="rounded-full bg-navy px-2.5 py-1 text-xs font-bold text-gold tabular-nums">
            Avg {avgPct}%
          </span>
        </div>

        <div className="flex h-36 items-end justify-between gap-2.5 pt-2">
          {results.map((r) => {
            const pct = Number(r.total) > 0 ? Math.round((Number(r.marks) / Number(r.total)) * 100) : 0;
            const selected = activeSubject === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onMouseEnter={() => setActiveSubject(r.id)}
                onClick={() => setActiveSubject(r.id)}
                className="group flex flex-1 flex-col items-center gap-1.5"
              >
                <span className={`text-[10px] font-bold tabular-nums ${selected ? "text-brand" : "text-slate-400"}`}>
                  {pct}%
                </span>
                <div className="flex h-24 w-full items-end justify-center">
                  <div
                    className={`w-7 rounded-full transition-all duration-300 ${
                      selected
                        ? "bg-gradient-to-t from-navy via-brand to-blue-400 shadow-glow"
                        : "bg-blue-100 group-hover:bg-blue-200"
                    }`}
                    style={{ height: `${Math.max(15, pct)}%` }}
                  />
                </div>
                <span className="w-full truncate text-center text-[10px] font-semibold text-slate-600">
                  {r.subject.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bento-card flex flex-col justify-between space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-ink">Attendance Breakdown</h2>
            <p className="text-xs text-slate-400">{attendance.length} sessions recorded</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 tabular-nums">
            {Math.round((present / totalAtt) * 100)}% On Time
          </span>
        </div>

        <div className="space-y-3">
          {[
            { label: "Present", value: present, bar: "from-emerald-500 to-teal-400" },
            { label: "Late", value: late, bar: "from-amber-500 to-gold" },
            { label: "Absent", value: absent, bar: "from-rose-500 to-pink-400" },
          ].map((item) => {
            const pct = Math.round((item.value / totalAtt) * 100);
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-ink">{item.label}</span>
                  <span className="text-slate-500 tabular-nums">
                    {item.value} days ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${item.bar} transition-all duration-500`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
