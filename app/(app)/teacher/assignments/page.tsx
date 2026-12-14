import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { AwardIcon, ClipboardListIcon, LinkIcon, PlusIcon } from "@/components/icons";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { TeacherAnalytics } from "../teacher-charts";

export default async function Page() {
  const { s } = await requireRole("teacher", "admin");
  const [{ data: clRaw }, { data: aRaw }, { data: attRaw }, subRes] = await Promise.all([
    s.from("classes").select("id,name").order("name"),
    s.from("assignments").select("*, classes(name)").order("due_date"),
    s.from("attendance").select("status"),
    s
      .from("assignment_submissions")
      .select("*, students(full_name), assignments(title)")
      .order("submitted_at", { ascending: false }),
  ]);

  const sample = getSamplePortalBundle();
  const isSampleMode = !clRaw?.length && !aRaw?.length;
  const cl = clRaw?.length ? clRaw : sample.classes;
  const a = aRaw?.length ? aRaw : sample.assignments;
  const att = attRaw?.length ? attRaw : sample.attendance;
  const submissions = isSampleMode
    ? sample.submissions
    : subRes.error
      ? []
      : subRes.data ?? [];

  async function add(f: FormData) {
    "use server";
    const { s } = await requireRole("teacher", "admin");
    await s.from("assignments").insert({
      class_id: f.get("class"),
      title: f.get("title"),
      due_date: f.get("due") || null,
    });
    revalidatePath("/admin");
    revalidatePath("/teacher/assignments");
    revalidatePath("/teacher");
    revalidatePath("/student");
  }

  async function gradeSubmission(f: FormData) {
    "use server";
    const { s } = await requireRole("teacher", "admin");
    const id = String(f.get("id") ?? "");
    const grade = String(f.get("grade") ?? "").trim();
    if (!id || !grade) return;
    await s.from("assignment_submissions").update({ grade }).eq("id", id);
    revalidatePath("/teacher/assignments");
    revalidatePath("/student");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Assignments & Submissions</h1>
          <p className="text-xs text-slate-500">Publish class homework, review student work links, and grade submissions.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
          <ClipboardListIcon className="h-4 w-4 text-brand" />
          {a.length} active tasks · {submissions.length} submissions
        </span>
      </div>

      <TeacherAnalytics attendance={att} assignments={a} classes={cl} />

      <ActionForm action={add} successTitle="Assignment published" resetOnSuccess className="card grid gap-3 md:grid-cols-[180px_1fr_180px_auto]">
        <select name="class" required className="inp">
          {cl?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input name="title" required placeholder="Assignment title" className="inp" />
        <input name="due" type="date" className="inp" />
        <button className="btn">
          <PlusIcon className="h-4 w-4" /> Publish
        </button>
      </ActionForm>

      <div className="grid gap-3 md:grid-cols-2">
        {a?.map((x) => (
          <div key={x.id} className="bento-card flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-ink">{x.title}</p>
              <p className="mt-1 text-xs text-slate-400">Due {x.due_date ?? "—"}</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-brand">
              {x.classes?.name || "Class"}
            </span>
          </div>
        ))}
      </div>

      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AwardIcon className="h-4 w-4 text-brand" />
            <h2 className="text-sm font-bold text-ink">Student Submissions & Grading</h2>
          </div>
          <span className="text-xs text-slate-400">
            {subRes.error ? "Run schema.sql to enable live grading" : `${submissions.length} submitted`}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {submissions.map((sub) => {
            const safeUrl =
              sub.submission_url && /^https?:\/\//i.test(sub.submission_url) ? sub.submission_url : null;
            return (
              <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-[200px] space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">
                      {(sub.students as { full_name?: string } | null)?.full_name ?? "Student"}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                      {(sub.assignments as { title?: string } | null)?.title ?? "Assignment"}
                    </span>
                  </div>
                  {sub.note && <p className="text-xs text-slate-500">{sub.note}</p>}
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <LinkIcon className="h-3 w-3" /> Open submitted link
                    </a>
                  ) : sub.submission_url ? (
                    <span className="text-xs text-slate-500">{sub.submission_url}</span>
                  ) : null}
                </div>

                {!isSampleMode ? (
                  <ActionForm
                    action={gradeSubmission}
                    successTitle="Submission graded"
                    resetOnSuccess={false}
                    className="flex items-center gap-2"
                  >
                    <input type="hidden" name="id" value={sub.id} />
                    <input
                      name="grade"
                      defaultValue={sub.grade ?? ""}
                      required
                      placeholder="e.g. A+ (95%)"
                      className="inp !w-36 !py-1.5 !text-xs"
                    />
                    <button type="submit" className="btn !rounded-full !px-3.5 !py-1.5 !text-xs">
                      Save grade
                    </button>
                  </ActionForm>
                ) : (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    {sub.grade || "Submitted"}
                  </span>
                )}
              </div>
            );
          })}

          {!submissions.length && (
            <p className="py-5 text-center text-xs text-slate-400">
              No student submissions uploaded yet. Students can submit links from their dashboard.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
