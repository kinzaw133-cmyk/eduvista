import { requireRole } from "@/lib/auth";
import { CalendarCheckIcon } from "@/components/icons";
import { ExportCsvButton } from "@/components/export-csv-button";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { TeacherAnalytics } from "../teacher-charts";
import { OfflineAttendanceClient } from "./offline-attendance-client";

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string }>;
}) {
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

  const { data: stRaw } =
    cid && !isSampleFallback
      ? await s.from("students").select("id,gr_number,full_name").eq("class_id", cid).order("full_name")
      : { data: [] };

  const st = isSampleFallback
    ? sample.students.filter((row) => row.class_id === cid)
    : stRaw ?? [];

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
  const activeClassName = cl?.find((c) => c.id === cid)?.name ?? "Class";
  const csvRows = st.map((stu: any) => [
    stu.gr_number ?? "",
    stu.full_name,
    activeClassName,
    latestStatus.get(stu.id) ?? "unmarked",
    latestDate.get(stu.id) ?? new Date().toISOString().slice(0, 10),
  ]);

  const clientStudents = st.map((stu: any) => ({
    id: stu.id,
    gr_number: stu.gr_number ?? undefined,
    full_name: stu.full_name,
    status: latestStatus.get(stu.id),
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Mark Attendance (Offline PWA Ready)</h1>
          <p className="text-xs text-slate-500">
            Select a classroom below. Entries queue locally during weak internet or load-shedding and auto-sync when online.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton
            filename={`${activeClassName.toLowerCase().replace(/\s+/g, "-")}-attendance.csv`}
            headers={["GR No", "Student Name", "Class", "Latest Status", "Date"]}
            rows={csvRows}
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
            <CalendarCheckIcon className="h-4 w-4 text-brand" />
            {st.length} students in class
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

      <OfflineAttendanceClient
        classId={cid || "default"}
        className={activeClassName}
        initialStudents={clientStudents}
        disabled={isSampleFallback}
      />
    </div>
  );
}
