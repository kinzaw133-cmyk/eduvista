import { requireRole } from "@/lib/auth";
import { CalendarCheckIcon, VideoIcon } from "@/components/icons";

const STATUS_BADGE: Record<string, string> = {
  present: "bg-emerald-50 text-emerald-700",
  late: "bg-amber-50 text-amber-700",
  absent: "bg-rose-50 text-rose-700",
};

export default async function Page() {
  const { s, p } = await requireRole("student", "parent");
  const { data: me } = await s
    .from("students")
    .select("*, classes(name,zoom_link)")
    .or(`profile_id.eq.${p.id},parent_profile_id.eq.${p.id}`)
    .limit(1)
    .maybeSingle();
  if (!me) {
    return (
      <div className="card">
        <h1 className="text-lg font-bold text-ink">Student Portal</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your account isn&apos;t linked to a student record yet. Ask the principal to link it.
        </p>
      </div>
    );
  }

  const [{ data: att }, { data: res }, { data: asg }, { data: tt }] = await Promise.all([
    s.from("attendance").select("id,status,date").eq("student_id", me.id).order("date", { ascending: false }),
    s.from("results").select("*").eq("student_id", me.id),
    s.from("assignments").select("*").eq("class_id", me.class_id).order("due_date"),
    s.from("timetable").select("*, teachers(full_name)").eq("class_id", me.class_id).order("day"),
  ]);

  const pres = att?.filter((a) => a.status === "present").length ?? 0;
  const attPct = att?.length ? Math.round((pres / att.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-r from-[#0B1F44] via-[#13326B] to-[#1D4ED8] p-6 text-white shadow-[0_20px_50px_rgba(11,31,68,0.2)]">
        <p className="text-xs uppercase tracking-widest text-indigo-200/70">
          {p.role === "parent" ? "Parent Portal" : "Student Dashboard"}
        </p>
        <h1 className="mt-1 text-2xl font-bold">
          {me.full_name} · <span className="font-serif italic text-gold">{me.classes?.name}</span>
        </h1>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="bento-card">
          <p className="text-xs font-medium text-slate-400">Attendance</p>
          <div className="mt-2 text-3xl font-extrabold text-ink tabular-nums">{attPct}%</div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-brand to-indigo-400" style={{ width: `${attPct}%` }} />
          </div>
        </div>

        <div className="bento-card">
          <p className="text-xs font-medium text-slate-400">Fees (Paid / Total)</p>
          <div className="mt-2 text-3xl font-extrabold text-ink tabular-nums">
            {me.fee_paid} / {me.fee_total}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {Number(me.fee_paid) >= Number(me.fee_total) ? "Fees cleared" : "Balance pending"}
          </p>
        </div>

        <div className="bento-card flex flex-col justify-between">
          <p className="text-xs font-medium text-slate-400">Online Class</p>
          {me.classes?.zoom_link ? (
            <a href={me.classes.zoom_link} target="_blank" rel="noopener noreferrer" className="btn-lime mt-3 w-fit">
              <VideoIcon className="h-4 w-4" /> Join Zoom
            </a>
          ) : (
            <p className="mt-2 text-sm text-slate-400">No link set</p>
          )}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="card space-y-3">
          <h2 className="text-sm font-bold text-ink">Results</h2>
          <div className="divide-y divide-slate-100">
            {res?.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-medium text-ink">{r.subject}</span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-brand tabular-nums">
                  {r.marks}/{r.total}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card space-y-3">
          <h2 className="text-sm font-bold text-ink">Assignments</h2>
          <div className="divide-y divide-slate-100">
            {asg?.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-medium text-ink">{a.title}</span>
                <span className="text-xs text-slate-400">due {a.due_date ?? "—"}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
            <CalendarCheckIcon className="h-4 w-4 text-brand" /> Recent Attendance
          </h2>
          <div className="divide-y divide-slate-100">
            {att?.slice(0, 6).map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-slate-600 tabular-nums">{a.date}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_BADGE[a.status] ?? "bg-slate-100 text-slate-600"}`}>
                  {a.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card space-y-3">
          <h2 className="text-sm font-bold text-ink">Class Timetable</h2>
          <div className="divide-y divide-slate-100">
            {tt?.map((slot) => (
              <div key={slot.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-ink">{slot.subject}</p>
                  <p className="text-xs text-slate-400">{slot.teachers?.full_name ?? "Faculty"}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-navy tabular-nums">
                  {slot.day} · {slot.start_time}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
