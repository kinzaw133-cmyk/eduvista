"use client";

import { useMemo } from "react";
import { PieChartCard, type PieSlice } from "@/components/pie-chart";

const CLASS_PIE_PALETTE = [
  "#2563EB",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#0EA5E9",
  "#EC4899",
];

export function TeacherAnalytics({
  attendance,
  assignments,
  classes,
}: {
  attendance: Array<{ status: string }>;
  assignments: Array<{ class_id: string; classes?: { name?: string } | Array<{ name?: string }> | null }>;
  classes: Array<{ id: string; name: string }>;
}) {
  const present = attendance.filter((a) => a.status === "present").length;
  const late = attendance.filter((a) => a.status === "late").length;
  const absent = attendance.filter((a) => a.status === "absent").length;
  const total = Math.max(attendance.length, 1);
  const presentPct = Math.round((present / total) * 100);

  const attendanceSlices = useMemo<PieSlice[]>(
    () => [
      { id: "present", label: "Present", value: present, color: "#10B981", displayValue: `${present} entries` },
      { id: "late", label: "Late", value: late, color: "#F59E0B", displayValue: `${late} entries` },
      { id: "absent", label: "Absent", value: absent, color: "#F43F5E", displayValue: `${absent} entries` },
    ],
    [present, late, absent]
  );

  const assignmentSlices = useMemo<PieSlice[]>(() => {
    const counts = classes
      .map((c) => ({
        id: c.id,
        name: c.name,
        count: assignments.filter((a) => a.class_id === c.id).length,
      }))
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count);

    const head = counts.slice(0, 5);
    const tailCount = counts.slice(5).reduce((sum, c) => sum + c.count, 0);
    const slices: PieSlice[] = head.map((c, idx) => ({
      id: c.id,
      label: c.name,
      value: c.count,
      color: CLASS_PIE_PALETTE[idx % CLASS_PIE_PALETTE.length],
      displayValue: `${c.count} ${c.count === 1 ? "task" : "tasks"}`,
    }));

    if (tailCount > 0) {
      slices.push({
        id: "other",
        label: "Other Classes",
        value: tailCount,
        color: "#64748B",
        displayValue: `${tailCount} tasks`,
      });
    }
    return slices;
  }, [assignments, classes]);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <PieChartCard
        title="Attendance Overview"
        subtitle={`${attendance.length} recorded entries`}
        badge={`${presentPct}% Present`}
        slices={attendanceSlices}
      />

      <PieChartCard
        title="Assignments by Class"
        subtitle="Workload distribution across grades"
        badge={`${assignments.length} total`}
        slices={assignmentSlices}
        emptyLabel="No assignments published yet"
      />
    </div>
  );
}
