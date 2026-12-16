import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { TeachersDirectoryClient } from "./teachers-client";

export default async function Page() {
  const { s } = await requireRole("admin");
  const [{ data: t }, { data: tt }, { data: profilesRaw }] = await Promise.all([
    s.from("teachers").select("*").order("full_name"),
    s.from("timetable").select("id, teacher_id, class_id, subject, day, start_time, classes(name), teachers(*)").order("day"),
    s.from("profiles").select("id, full_name, role").eq("role", "teacher").order("full_name"),
  ]);

  const sample = getSamplePortalBundle();
  const isSampleFallback = !t?.length;
  const teachers = isSampleFallback ? sample.teachers : t;
  const timetable = !tt?.length ? (isSampleFallback ? sample.timetable : []) : tt;
  const teacherProfiles = profilesRaw?.length
    ? profilesRaw
    : sample.profiles.filter((pr) => pr.role === "teacher");

  async function add(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const profileId = String(f.get("profile_id") ?? "").trim();
    const teacherType = String(f.get("teacher_type") ?? "overall") === "specialized" ? "specialized" : "overall";
    const specialization = String(f.get("specialization") ?? "").trim() || null;

    const basePayload = {
      full_name: f.get("name"),
      department: f.get("department"),
      designation: String(f.get("designation") ?? "").trim() || null,
      cnic: String(f.get("cnic") ?? "").trim() || null,
      phone: String(f.get("phone") ?? "").trim() || null,
      base_salary: Number(f.get("base_salary") || 50000),
      profile_id: profileId || null,
    };

    const { error } = await s.from("teachers").insert({
      ...basePayload,
      teacher_type: teacherType,
      specialization,
    });

    if (error) {
      await s.from("teachers").insert(basePayload);
    }

    revalidatePath("/admin");
    revalidatePath("/admin/teachers");
    revalidatePath("/admin/staff-compliance");
    revalidatePath("/admin/timetable");
    revalidatePath("/teacher");
    revalidatePath("/teacher/schedule");
  }

  async function linkProfile(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const id = String(f.get("id") ?? "");
    const profileId = String(f.get("profile_id") ?? "").trim();
    if (!id) return;
    await s.from("teachers").update({ profile_id: profileId || null }).eq("id", id);
    revalidatePath("/admin");
    revalidatePath("/admin/teachers");
    revalidatePath("/teacher");
  }

  async function del(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    await s.from("teachers").delete().eq("id", f.get("id"));
    revalidatePath("/admin");
    revalidatePath("/admin/teachers");
    revalidatePath("/admin/timetable");
    revalidatePath("/teacher/schedule");
  }

  const normalizedTimetable = timetable.map((slot: any) => ({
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
    <TeachersDirectoryClient
      teachers={teachers as any[]}
      timetable={normalizedTimetable}
      teacherProfiles={teacherProfiles as any[]}
      isSampleFallback={isSampleFallback}
      addTeacherAction={add}
      linkProfileAction={linkProfile}
      deleteTeacherAction={del}
    />
  );
}
