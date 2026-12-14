import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { ExportCsvButton } from "@/components/export-csv-button";
import { AwardIcon, TrashIcon } from "@/components/icons";
import { getSamplePortalBundle, SAMPLE_SUBJECTS } from "@/lib/sample-data";

function computeGrade(marks: number, total: number): { letter: string; pct: number; tone: string } {
  const pct = total > 0 ? Math.round((marks / total) * 100) : 0;
  if (pct >= 80) return { letter: "A-1", pct, tone: "bg-emerald-50 text-emerald-700" };
  if (pct >= 70) return { letter: "A", pct, tone: "bg-blue-50 text-brand" };
  if (pct >= 60) return { letter: "B", pct, tone: "bg-indigo-50 text-indigo-700" };
  if (pct >= 50) return { letter: "C", pct, tone: "bg-amber-50 text-amber-700" };
  if (pct >= 40) return { letter: "D", pct, tone: "bg-orange-50 text-orange-700" };
  if (pct >= 33) return { letter: "E", pct, tone: "bg-slate-100 text-slate-700" };
  return { letter: "F", pct, tone: "bg-rose-50 text-rose-700" };
}

export default async function TeacherResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; subject?: string }>;
}) {
  const { s } = await requireRole("teacher", "admin");
  const { class: requestedClass, subject: requestedSubject } = await searchParams;

  const [{ data: clRaw }, { data: subRaw }, { data: resRaw }] = await Promise.all([
    s.from("classes").select("id, name").order("name"),
    s.from("subjects").select("id, class_id, name").order("name"),
    s.from("results").select("id, student_id, subject, marks, total").order("subject"),
  ]);

  const sample = getSamplePortalBundle();
  const isSampleFallback = !clRaw?.length;
  const classes = clRaw?.length ? clRaw : sample.classes;
  const cid = requestedClass ?? classes[0]?.id;
  const activeClass = classes.find((c) => c.id === cid);

  const { data: stRaw } =
    cid && !isSampleFallback
      ? await s.from("students").select("id, full_name, class_id").eq("class_id", cid).order("full_name")
      : { data: [] };

  const students = isSampleFallback
    ? sample.students.filter((row) => row.class_id === cid)
    : stRaw ?? [];

  const allResults = isSampleFallback ? sample.results : resRaw ?? [];
  const studentIds = new Set(students.map((stu) => stu.id));
  const classResults = allResults.filter((r) => studentIds.has(r.student_id));

  const classSubjects = Array.from(
    new Set([
      ...(subRaw ?? []).filter((sub) => sub.class_id === cid).map((sub) => sub.name),
      ...SAMPLE_SUBJECTS.filter((sub) => sub.class_id === cid).map((sub) => sub.name),
      ...classResults.map((r) => r.subject),
    ])
  ).sort();

  const defaultSubject = requestedSubject || classSubjects[0] || "Mathematics";

  async function saveMark(f: FormData) {
    "use server";
    const { s } = await requireRole("teacher", "admin");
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
    revalidatePath("/admin");
    revalidatePath("/bise");
    revalidatePath("/teacher/results");
    revalidatePath("/student");
  }

  async function deleteMark(f: FormData) {
    "use server";
    const { s } = await requireRole("teacher", "admin");
    const id = String(f.get("id") ?? "");
    if (!id) return;
    await s.from("results").delete().eq("id", id);
    revalidatePath("/admin");
    revalidatePath("/teacher/results");
    revalidatePath("/student");
  }

  const studentNameMap = new Map(students.map((stu) => [stu.id, stu.full_name]));
  const csvRows = classResults.map((row) => {
    const { letter, pct } = computeGrade(Number(row.marks), Number(row.total));
    return [
      studentNameMap.get(row.student_id) ?? "Student",
      activeClass?.name ?? "Class",
      row.subject,
      Number(row.marks),
      Number(row.total),
      `${pct}%`,
      letter,
    ];
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Gradebook & Exam Marks</h1>
          <p className="text-xs text-slate-500">
            {isSampleFallback
              ? "Showing sample student scores until classrooms and students are added in Admin."
              : "Record or update student exam scores per subject. Existing student-subject records update automatically."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton
            filename={`${(activeClass?.name ?? "class").toLowerCase().replace(/\s+/g, "-")}-gradebook.csv`}
            headers={["Student", "Class", "Subject", "Marks", "Total", "Percentage", "Grade"]}
            rows={csvRows}
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
            <AwardIcon className="h-4 w-4 text-brand" />
            {classResults.length} grades recorded
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {classes.map((c) => (
          <a
            key={c.id}
            href={`?class=${c.id}`}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ${
              cid === c.id
                ? "bg-navy text-white shadow-glow"
                : "bg-white text-slate-600 shadow-bento ring-1 ring-slate-200/80 hover:-translate-y-0.5 hover:text-ink"
            }`}
          >
            {c.name}
          </a>
        ))}
      </div>

      <div className="card space-y-3">
        <div>
          <h2 className="text-sm font-bold text-ink">Enter / Update Student Score ({activeClass?.name ?? "Class"})</h2>
          <p className="text-xs text-slate-500">
            Pick any subject and enter obtained marks out of total marks.
          </p>
        </div>

        <datalist id="gradebook-subjects">
          {classSubjects.map((sub) => (
            <option key={sub} value={sub} />
          ))}
        </datalist>

        <div className="divide-y divide-slate-100">
          {students.map((stu) => {
            const currentMatch = classResults.find(
              (r) => r.student_id === stu.id && r.subject.toLowerCase() === defaultSubject.toLowerCase()
            );

            return (
              <ActionForm
                key={stu.id}
                action={saveMark}
                successTitle="Marks saved"
                successText={`Saved result for ${stu.full_name}.`}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <input type="hidden" name="student_id" value={stu.id} />
                <div className="min-w-[160px]">
                  <p className="text-sm font-semibold text-ink">{stu.full_name}</p>
                  <p className="text-[11px] text-slate-400">
                    {classResults.filter((r) => r.student_id === stu.id).length} subjects graded
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    name="subject"
                    list="gradebook-subjects"
                    defaultValue={defaultSubject}
                    required
                    placeholder="Subject"
                    className="inp !w-44"
                  />
                  <input
                    name="marks"
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    defaultValue={currentMatch ? Number(currentMatch.marks) : ""}
                    placeholder="Obtained"
                    className="inp !w-24"
                  />
                  <span className="text-xs text-slate-400">/</span>
                  <input
                    name="total"
                    type="number"
                    min={1}
                    step="1"
                    required
                    defaultValue={currentMatch ? Number(currentMatch.total) : 100}
                    placeholder="Total"
                    className="inp !w-20"
                  />
                  <input
                    name="practical_marks"
                    type="number"
                    min={0}
                    step="1"
                    defaultValue={0}
                    placeholder="Prac"
                    title="Practical marks (optional)"
                    className="inp !w-16"
                  />
                  <input
                    name="practical_total"
                    type="number"
                    min={0}
                    step="1"
                    defaultValue={0}
                    placeholder="P.Max"
                    title="Practical max marks"
                    className="inp !w-16"
                  />
                  <button type="submit" className="btn px-3.5 py-2 text-xs">
                    Save score
                  </button>
                </div>
              </ActionForm>
            );
          })}

          {!students.length && (
            <p className="py-6 text-center text-xs text-slate-400">
              No students enrolled in {activeClass?.name ?? "this class"} yet.
            </p>
          )}
        </div>
      </div>

      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink">Recorded Marks Ledger</h2>
          <span className="text-xs text-slate-400">{activeClass?.name ?? "Selected class"}</span>
        </div>

        <div className="divide-y divide-slate-100">
          {classResults.map((row) => {
            const grade = computeGrade(Number(row.marks), Number(row.total));
            return (
              <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-ink">{studentNameMap.get(row.student_id) ?? "Student"}</p>
                  <p className="text-xs text-slate-500">{row.subject}</p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-semibold text-navy">
                    {row.marks} / {row.total} ({grade.pct}%)
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${grade.tone}`}>
                    {grade.letter}
                  </span>
                  {!isSampleFallback && (
                    <ActionForm
                      action={deleteMark}
                      successTitle="Result deleted"
                      confirmTitle="Delete mark entry?"
                      confirmText={`Remove ${row.subject} mark for ${studentNameMap.get(row.student_id) ?? "this student"}?`}
                      confirmButtonText="Delete"
                      danger
                    >
                      <input type="hidden" name="id" value={row.id} />
                      <button
                        type="submit"
                        aria-label={`Delete ${row.subject} mark`}
                        className="rounded-xl p-1.5 text-rose-500 hover:bg-rose-50"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    </ActionForm>
                  )}
                </div>
              </div>
            );
          })}

          {!classResults.length && (
            <p className="py-5 text-center text-xs text-slate-400">
              No marks recorded for {activeClass?.name ?? "this class"} yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
