import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { BookOpenIcon, ClockIcon, PlusIcon, TrashIcon, UsersIcon } from "@/components/icons";
import { getSamplePortalBundle, SAMPLE_SUBJECTS } from "@/lib/sample-data";
import { getTeacherTrack } from "@/lib/teachers-meta";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DAY_LABELS: Record<string, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
};

export default async function AdminTimetablePage() {
  const { s } = await requireRole("admin");
  const [{ data: clRaw }, { data: tchRaw }, { data: subRaw }, { data: ttRaw }] = await Promise.all([
    s.from("classes").select("id, name").order("name"),
    s.from("teachers").select("*").order("full_name"),
    s.from("subjects").select("id, class_id, name").order("name"),
    s.from("timetable").select("id, teacher_id, class_id, subject, day, start_time, classes(name), teachers(*)").order("start_time"),
  ]);

  const sample = getSamplePortalBundle();
  const isSampleFallback = !clRaw?.length && !ttRaw?.length;
  const classes = clRaw?.length ? clRaw : sample.classes;
  const teachers = tchRaw?.length ? tchRaw : sample.teachers;
  const timetable = isSampleFallback ? sample.timetable : ttRaw ?? [];

  const subjectNames = Array.from(
    new Set([
      ...(subRaw ?? []).map((row) => row.name),
      ...SAMPLE_SUBJECTS.map((row) => row.name),
    ])
  ).sort();

  async function addSlot(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const classId = String(f.get("class_id") ?? "").trim();
    const teacherIdRaw = String(f.get("teacher_id") ?? "").trim();
    const subject = String(f.get("subject") ?? "").trim();
    const day = String(f.get("day") ?? "Mon").trim();
    const startTime = String(f.get("start_time") ?? "").trim();
    if (!classId || !subject || !startTime) return;

    await s.from("timetable").insert({
      class_id: classId,
      teacher_id: teacherIdRaw || null,
      subject,
      day,
      start_time: startTime,
    });
    revalidatePath("/admin/timetable");
    revalidatePath("/admin/classes");
    revalidatePath("/admin/teachers");
    revalidatePath("/teacher");
    revalidatePath("/student");
  }

  async function removeSlot(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const id = String(f.get("id") ?? "");
    if (!id) return;
    await s.from("timetable").delete().eq("id", id);
    revalidatePath("/admin/timetable");
    revalidatePath("/admin/classes");
    revalidatePath("/admin/teachers");
    revalidatePath("/teacher");
    revalidatePath("/student");
  }

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const teacherObjMap = new Map(teachers.map((t: any) => [t.id, t]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t.full_name]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Timetable Manager</h1>
          <p className="text-xs text-slate-500">
            {isSampleFallback
              ? "Previewing sample weekly timetable. Create classes & teachers to store live campus slots."
              : "Schedule weekly subjects, start times, classrooms, and faculty assignments."}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
          <ClockIcon className="h-4 w-4 text-brand" />
          {timetable.length} scheduled slots
        </span>
      </div>

      <ActionForm
        action={addSlot}
        successTitle="Timetable slot added"
        resetOnSuccess
        className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_1.2fr_0.75fr_0.85fr_auto]"
      >
        <select name="class_id" required className="inp" defaultValue="">
          <option value="" disabled>
            Select class
          </option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select name="teacher_id" className="inp" defaultValue="">
          <option value="">Assign teacher (optional)</option>
          {teachers.map((t: any) => (
            <option key={t.id} value={t.id}>
              {t.full_name} ({getTeacherTrack(t) === "specialized" ? "Specialized" : "Overall"})
            </option>
          ))}
        </select>

        <div>
          <input
            name="subject"
            list="timetable-subject-list"
            required
            placeholder="Subject (e.g. Mathematics)"
            className="inp"
          />
          <datalist id="timetable-subject-list">
            {subjectNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        <select name="day" className="inp" defaultValue="Mon">
          {DAYS.map((day) => (
            <option key={day} value={day}>
              {day}
            </option>
          ))}
        </select>

        <input name="start_time" type="time" required defaultValue="08:30" className="inp" />

        <button className="btn">
          <PlusIcon className="h-4 w-4" /> Add slot
        </button>
      </ActionForm>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DAYS.map((day) => {
          const daySlots = timetable
            .filter((slot) => slot.day === day)
            .sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));

          return (
            <div key={day} className="bento-card flex flex-col justify-between space-y-3">
              <div>
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-ink">
                    <span className="grid h-7 w-7 place-items-center rounded-xl bg-blue-50 text-xs font-bold text-brand">
                      {day}
                    </span>
                    {DAY_LABELS[day] ?? day}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {daySlots.length} {daySlots.length === 1 ? "class" : "classes"}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {daySlots.map((slot) => {
                    const clsName =
                      (slot.classes as { name?: string } | null)?.name ??
                      classMap.get(slot.class_id) ??
                      "Class";
                    const slotTeacherObj =
                      (slot.teachers as any) ??
                      (slot.teacher_id ? teacherObjMap.get(slot.teacher_id) : undefined);
                    const teacherName =
                      slotTeacherObj?.full_name ??
                      (slot.teacher_id ? teacherMap.get(slot.teacher_id) : undefined) ??
                      "Unassigned";
                    const slotTrack = slotTeacherObj ? getTeacherTrack(slotTeacherObj) : "overall";
                    const timeLabel = String(slot.start_time).slice(0, 5);

                    return (
                      <div
                        key={slot.id}
                        className="flex items-start justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-navy px-2 py-0.5 text-[10px] font-bold text-white">
                              {timeLabel}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-brand">
                              <BookOpenIcon className="h-3 w-3" /> {clsName}
                            </span>
                            {slot.teacher_id && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  slotTrack === "specialized"
                                    ? "bg-indigo-100 text-brand"
                                    : "bg-emerald-100 text-emerald-700"
                                }`}
                              >
                                {slotTrack === "specialized" ? "Specialized" : "Overall"}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-ink">{slot.subject}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                            <UsersIcon className="h-3 w-3 text-slate-400" /> {teacherName}
                          </p>
                        </div>

                        {!isSampleFallback && (
                          <ActionForm
                            action={removeSlot}
                            successTitle="Slot removed"
                            confirmTitle="Remove timetable slot?"
                            confirmText={`Delete ${slot.subject} (${clsName}, ${day} ${timeLabel})?`}
                            confirmButtonText="Remove"
                            danger
                          >
                            <input type="hidden" name="id" value={slot.id} />
                            <button
                              type="submit"
                              aria-label={`Remove ${slot.subject}`}
                              className="rounded-xl p-1.5 text-rose-500 hover:bg-rose-50"
                            >
                              <TrashIcon className="h-3.5 w-3.5" />
                            </button>
                          </ActionForm>
                        )}
                      </div>
                    );
                  })}

                  {!daySlots.length && (
                    <p className="rounded-2xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-400">
                      No classes scheduled for {day}.
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
