import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { CalendarCheckIcon } from "@/components/icons";
import { ActionForm } from "@/components/action-form";
import { ExportCsvButton } from "@/components/export-csv-button";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { TeacherAnalytics } from "../teacher-charts";

const STATUS_BADGE: Record<string, string> = {
  present: "bg-emerald-50 text-emerald-700",
  late: "bg-amber-50 text-amber-700",
  absent: "bg-rose-50 text-rose-700",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ class?: string }> }) {
  const { s } = await requireRole("teacher", "admin");
  const { class: requestedClass } = await searchParams;
  const [{ data: clRaw }, { data: asgRaw }, { data: attRaw }] = await Promise.all([
    s.from("classes").select("id,name").order("name"),
    s.from("assignments").select("class_id,classes(name)"),
    s.from("attendance").select("student_id,status,date").order("date", { ascending: false }),
  ]);

  const sample = getSamplePortalBundle();
  const isSampleFallback = !clRaw?.length;
  const cl = clRaw?.length ? clRaw : sample.classes;
  const cid = requestedClass ?? cl?.[0]?.id;

  const { data: stRaw } = cid && !isSampleFallback
    ? await s.from("students").select("id,full_name").eq("class_id", cid).order("full_name")
    : { data: [] };

  const st = isSampleFallback
    ? sample.students.filter((row) => row.class_id === cid)
    : stRaw;

  const att = attRaw?.length ? attRaw : sample.attendance;
  const asg = asgRaw?.length ? asgRaw : sample.assignments;

  const latestStatus = new Map<string, string>();
  const latestDate = new Map<string, string>();
  for (const row of att) {
    if (!latestStatus.has(row.student_id)) {
      latestStatus.set(row.student_id, row.status);
      latestDate.set(row.student_id, row.date);
    }
  }
  const activeClassName = cl?.find((c) => c.id === cid)?.name ?? "class";
  const csvRows = (st ?? []).map((stu) => [
    stu.full_name,
    activeClassName,
    latestStatus.get(stu.id) ?? "unmarked",
    latestDate.get(stu.id) ?? new Date().toISOString().slice(0, 10),
  ]);

  async function mark(f: FormData) {
    "use server";
    const { s } = await requireRole("teacher", "admin");
    await s
      .from("attendance")
      .upsert(
        { student_id: f.get("id"), status: f.get("status"), date: new Date().toISOString().slice(0, 10) },
        { onConflict: "student_id,date" }
      );
    revalidatePath("/admin");
    revalidatePath("/teacher");
    revalidatePath("/teacher/attendance");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Mark Attendance</h1>
          <p className="text-xs text-slate-500">
            {isSampleFallback
              ? "Showing sample class analytics & roster until classes/students are added in Admin."
              : "Select a classroom below to mark today's student attendance."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton
            filename={`${activeClassName.toLowerCase().replace(/\s+/g, "-")}-attendance.csv`}
            headers={["Student Name", "Class", "Latest Status", "Date"]}
            rows={csvRows}
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
            <CalendarCheckIcon className="h-4 w-4 text-brand" />
            {st?.length ?? 0} students in class
          </span>
        </div>
      </div>

      <TeacherAnalytics attendance={att} assignments={asg} classes={cl} />

      <div className="flex flex-wrap gap-2">
        {cl?.map((c) => (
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

      <div className="card divide-y divide-slate-100">
        {st?.map((x) => {
          const currentStatus = latestStatus.get(x.id);
          return (
            <ActionForm
              key={x.id}
              action={mark}
              successTitle="Attendance saved"
              successText={`Updated ${x.full_name}`}
              resetOnSuccess={false}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-semibold text-ink">{x.full_name}</span>
                {currentStatus && (
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[currentStatus] ?? "bg-slate-100 text-slate-600"}`}>
                    {currentStatus}
                  </span>
                )}
              </div>
              <input type="hidden" name="id" value={x.id} />
              <span className="flex gap-1.5">
                {(["present", "absent", "late"] as const).map((v) => (
                  <button
                    key={v}
                    name="status"
                    value={v}
                    disabled={isSampleFallback}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
                      currentStatus === v
                        ? "border-navy bg-navy text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-navy hover:bg-navy hover:text-white"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {v}
                  </button>
                ))}
              </span>
            </ActionForm>
          );
        })}
        {cid && !st?.length && <p className="py-4 text-sm text-slate-400">No students in this class.</p>}
      </div>
    </div>
  );
}
