"use client";

import { useMemo, useState } from "react";
import { PieChartCard, type PieSlice } from "@/components/pie-chart";

export function StudentCharts({
  results,
  attendance,
  feePaid = 0,
  feeTotal = 0,
}: {
  results: Array<{ id: string; subject: string; marks: number; total: number }>;
  attendance: Array<{ status: string }>;
  feePaid?: number;
  feeTotal?: number;
}) {
  const [activeSubject, setActiveSubject] = useState<string>(results[0]?.id ?? "");
  const [secondaryPie, setSecondaryPie] = useState<"fees" | "grades">(feeTotal > 0 ? "fees" : "grades");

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

  const attendanceSlices = useMemo<PieSlice[]>(
    () => [
      { id: "present", label: "Present", value: present, color: "#10B981", displayValue: `${present} days` },
      { id: "late", label: "Late", value: late, color: "#F59E0B", displayValue: `${late} days` },
      { id: "absent", label: "Absent", value: absent, color: "#F43F5E", displayValue: `${absent} days` },
    ],
    [present, late, absent]
  );

  const secondarySlices = useMemo<PieSlice[]>(() => {
    if (secondaryPie === "fees" && feeTotal > 0) {
      const paid = Math.min(Math.max(feePaid, 0), feeTotal);
      const pending = Math.max(feeTotal - paid, 0);
      return [
        { id: "paid", label: "Fees Paid", value: paid, color: "#2563EB", displayValue: `Rs. ${paid.toLocaleString()}` },
        { id: "pending", label: "Pending Dues", value: pending, color: "#F59E0B", displayValue: `Rs. ${pending.toLocaleString()}` },
      ];
    }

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
      { id: "a-plus", label: "A+ (90%+)", value: aPlus, color: "#10B981", displayValue: `${aPlus} subjects` },
      { id: "a-grade", label: "A (80–89%)", value: aGrade, color: "#2563EB", displayValue: `${aGrade} subjects` },
      { id: "b-grade", label: "B (70–79%)", value: bGrade, color: "#8B5CF6", displayValue: `${bGrade} subjects` },
      { id: "below", label: "Below 70%", value: below, color: "#F59E0B", displayValue: `${below} subjects` },
    ];
  }, [secondaryPie, feePaid, feeTotal, results]);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <PieChartCard
          title="Attendance Breakdown"
          subtitle={`${attendance.length} sessions recorded`}
          badge={`${Math.round((present / totalAtt) * 100)}% On Time`}
          slices={attendanceSlices}
        />

        <PieChartCard
          title={secondaryPie === "fees" && feeTotal > 0 ? "Fee Clearance Share" : "Subject Grade Distribution"}
          subtitle={
            secondaryPie === "fees" && feeTotal > 0
              ? `Total term fee: Rs. ${feeTotal.toLocaleString()}`
              : `${results.length} graded subjects`
          }
          slices={secondarySlices}
          headerRight={
            feeTotal > 0 ? (
              <div className="flex rounded-full bg-slate-100 p-0.5 text-[10px] font-semibold">
                {(["fees", "grades"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSecondaryPie(tab)}
                    className={`rounded-full px-2 py-0.5 capitalize transition ${
                      secondaryPie === tab ? "bg-navy text-white shadow-sm" : "text-slate-500 hover:text-ink"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            ) : undefined
          }
        />
      </div>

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
                  {r.subject}
                </span>
              </button>
            );
          })}
          {!results.length && (
            <p className="w-full py-8 text-center text-xs text-slate-400">No subject scores published yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
