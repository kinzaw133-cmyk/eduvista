import { requireRole } from "@/lib/auth";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { TeacherScheduleClient } from "./schedule-client";

export default async function TeacherSchedulePage() {
  const { s, p } = await requireRole("teacher", "admin");

  const [ttRes, tchRes, myTchRes] = await Promise.all([
    s
      .from("timetable")
      .select("id, teacher_id, class_id, subject, day, start_time, classes(name, zoom_link), teachers(full_name, department)")
      .order("start_time"),
    s.from("teachers").select("id, full_name, department").order("full_name"),
    s.from("teachers").select("id").eq("profile_id", p.id).maybeSingle(),
  ]);

  const sample = getSamplePortalBundle();
  const rawSlots = ttRes.data?.length ? ttRes.data : sample.timetable;
  const teachers = tchRes.data?.length ? tchRes.data : sample.teachers;

  const slots = rawSlots.map((slot: any) => ({
    id: String(slot.id),
    teacher_id: slot.teacher_id ?? null,
    class_id: String(slot.class_id),
    subject: String(slot.subject),
    day: String(slot.day),
    start_time: String(slot.start_time),
    classes: Array.isArray(slot.classes) ? slot.classes[0] ?? null : slot.classes ?? null,
    teachers: Array.isArray(slot.teachers) ? slot.teachers[0] ?? null : slot.teachers ?? null,
  }));

  return (
    <TeacherScheduleClient
      slots={slots}
      teachers={teachers}
      defaultTeacherId={p.role === "teacher" ? myTchRes.data?.id : undefined}
    />
  );
}
