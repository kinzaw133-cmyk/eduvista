import { requireRole } from "@/lib/auth";
import { AlertsClient } from "./alerts-client";

export default async function AlertsPage() {
  const { s } = await requireRole("admin", "teacher");

  const [{ data: studentsRaw }, { data: attendanceRaw }, { data: logsRaw }] = await Promise.all([
    s.from("students").select("*, classes(name)").order("gr_number"),
    s.from("attendance").select("student_id, status, date").order("date", { ascending: false }),
    s.from("alert_logs").select("*").order("created_at", { ascending: false }).limit(40),
  ]);

  const latestStatus = new Map<string, string>();
  for (const row of attendanceRaw ?? []) {
    if (!latestStatus.has(row.student_id)) {
      latestStatus.set(row.student_id, row.status);
    }
  }

  const students = (studentsRaw ?? []).map((stu: any) => ({
    id: stu.id,
    gr_number: stu.gr_number || `GR-${stu.id}`,
    full_name: stu.full_name,
    father_name: stu.father_name || "Parent",
    whatsapp_number: stu.whatsapp_number || "",
    class_name: stu.classes?.name || "Unassigned",
    fee_paid: Number(stu.fee_paid ?? 0),
    fee_total: Number(stu.fee_total ?? 0),
    latest_attendance: latestStatus.get(stu.id) ?? "present",
  }));

  return <AlertsClient students={students} initialLogs={logsRaw ?? []} />;
}
