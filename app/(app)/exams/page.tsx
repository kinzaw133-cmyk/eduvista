import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { getSamplePortalBundle, SAMPLE_SUBJECTS } from "@/lib/sample-data";
import { ExamsResultsClient } from "./exams-client";

export default async function ExamsPage() {
  const { s, p } = await requireRole();
  const isStaff = p.role === "admin" || p.role === "teacher";

  const [{ data: classesRaw }, { data: studentsRaw }, { data: resultsRaw }, { data: subjectsRaw }, { data: examRaw }] =
    await Promise.all([
      s.from("classes").select("id, name").order("name"),
      s.from("students").select("id, gr_number, roll_number, full_name, father_name, class_id, profile_id, parent_profile_id, classes(name)").order("gr_number"),
      s.from("results").select("*").order("subject"),
      s.from("subjects").select("id, class_id, name").order("name"),
      s.from("exam_schedule").select("*, classes(name)").order("exam_date"),
    ]);

  const sample = getSamplePortalBundle();
  const classes = classesRaw?.length ? classesRaw : sample.classes;
  const allStudents = studentsRaw?.length ? studentsRaw : sample.students;
  const results = resultsRaw?.length ? resultsRaw : sample.results;
  const examSchedule = examRaw?.length ? examRaw : sample.examSchedule;

  const visibleStudents = isStaff
    ? allStudents
    : allStudents.filter((stu: any) =>
        p.studentId
          ? stu.id === p.studentId
          : stu.profile_id === p.id || stu.parent_profile_id === p.id
      );

  const studentsToRender = visibleStudents.length ? visibleStudents : allStudents.slice(0, 1);

  const subjectsByClass: Record<string, string[]> = {};
  for (const cls of classes) {
    const names = Array.from(
      new Set([
        ...(subjectsRaw ?? []).filter((sub: any) => sub.class_id === cls.id).map((sub: any) => sub.name),
        ...SAMPLE_SUBJECTS.filter((sub) => sub.class_id === cls.id).map((sub) => sub.name),
      ])
    ).sort();
    subjectsByClass[cls.id] = names;
  }

  async function saveMarkAction(f: FormData) {
    "use server";
    const { s } = await requireRole("admin", "teacher");
    const studentId = String(f.get("student_id") ?? "").trim();
    const subject = String(f.get("subject") ?? "").trim();
    const total = Math.max(1, Number(f.get("total") ?? 100));
    const marks = Math.max(0, Math.min(Number(f.get("marks") ?? 0), total));
    const practicalTotal = Math.max(0, Number(f.get("practical_total") ?? 0));
    const practicalMarks = Math.max(0, Math.min(Number(f.get("practical_marks") ?? 0), practicalTotal));
    if (!studentId || !subject || Number.isNaN(marks) || Number.isNaN(total)) return;

    const theoryTotal = Math.max(0, total - practicalTotal);
    const theoryMarks = Math.max(0, marks - practicalMarks);

    await s
      .from("results")
      .upsert(
        {
          student_id: studentId,
          subject,
          theory_marks: theoryMarks,
          theory_total: theoryTotal,
          practical_marks: practicalMarks,
          practical_total: practicalTotal,
          marks,
          total,
        },
        { onConflict: "student_id,subject" }
      );

    revalidatePath("/exams");
    revalidatePath("/teacher/results");
    revalidatePath("/bise");
    revalidatePath("/student");
    revalidatePath("/admin");
  }

  async function addExamAction(f: FormData) {
    "use server";
    const { s } = await requireRole("admin", "teacher");
    const classId = String(f.get("class_id") ?? "").trim();
    const examName = String(f.get("exam_name") ?? "Winter Mid-Term 2026").trim();
    const subject = String(f.get("subject") ?? "").trim();
    const examDate = String(f.get("exam_date") ?? "").trim();
    const startTime = String(f.get("start_time") ?? "09:00").trim();
    const room = String(f.get("room") ?? "Hall A").trim();
    const totalMarks = Math.max(1, Number(f.get("total_marks") ?? 100));
    if (!classId || !subject || !examDate) return;

    await s.from("exam_schedule").insert({
      class_id: classId,
      exam_name: examName,
      subject,
      exam_date: examDate,
      start_time: startTime,
      room,
      total_marks: totalMarks,
    });

    revalidatePath("/exams");
  }

  const normalizedStudents = studentsToRender.map((stu: any) => ({
    id: String(stu.id),
    gr_number: stu.gr_number ?? null,
    roll_number: stu.roll_number ?? null,
    full_name: String(stu.full_name ?? ""),
    father_name: stu.father_name ?? null,
    class_id: stu.class_id ?? null,
    classes: Array.isArray(stu.classes) ? stu.classes[0] ?? null : stu.classes ?? null,
  }));

  const normalizedSchedule = examSchedule.map((ex: any) => ({
    id: String(ex.id),
    class_id: String(ex.class_id),
    subject: String(ex.subject),
    exam_name: String(ex.exam_name),
    exam_date: String(ex.exam_date),
    start_time: String(ex.start_time),
    room: String(ex.room ?? "Hall A"),
    total_marks: Number(ex.total_marks ?? 100),
    classes: Array.isArray(ex.classes) ? ex.classes[0] ?? null : ex.classes ?? null,
  }));

  return (
    <ExamsResultsClient
      isStaff={isStaff}
      classes={classes}
      students={normalizedStudents}
      results={results}
      examSchedule={normalizedSchedule}
      subjectsByClass={subjectsByClass}
      saveMarkAction={saveMarkAction}
      addExamAction={addExamAction}
    />
  );
}
