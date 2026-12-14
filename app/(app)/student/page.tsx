import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import {
  AwardIcon,
  CalendarCheckIcon,
  ClipboardListIcon,
  LinkIcon,
  MegaphoneIcon,
  PrinterIcon,
  SparklesIcon,
  UploadIcon,
  VideoIcon,
  WalletIcon,
} from "@/components/icons";
import { PrintButton } from "@/components/print-button";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { StudentCharts } from "./student-charts";

const STATUS_BADGE: Record<string, string> = {
  present: "bg-emerald-50 text-emerald-700",
  late: "bg-amber-50 text-amber-700",
  absent: "bg-rose-50 text-rose-700",
};

function letterGrade(pct: number): string {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
}

export default async function Page() {
  const { s, p } = await requireRole("student", "parent");
  const { data: linked } = await s
    .from("students")
    .select("*, classes(name,zoom_link)")
    .or(`profile_id.eq.${p.id},parent_profile_id.eq.${p.id}`)
    .limit(1)
    .maybeSingle();

  const sample = getSamplePortalBundle();
  const isSamplePreview = !linked;
  const sampleStudent = p.role === "parent" ? sample.students[1] : sample.students[0];
  const sampleClass = sample.classes.find((c) => c.id === sampleStudent.class_id);

  const me = linked ?? {
    ...sampleStudent,
    full_name: p.role === "student" && p.full_name ? p.full_name : sampleStudent.full_name,
    classes: { name: sampleClass?.name ?? "Grade 5", zoom_link: sampleClass?.zoom_link ?? null },
  };

  let att: any[] = [];
  let res: any[] = [];
  let asg: any[] = [];
  let tt: any[] = [];
  let submissions: any[] = [];
  let feePayments: any[] = [];

  if (linked) {
    const [attRes, resRes, asgRes, ttRes, subRes, payRes] = await Promise.all([
      s.from("attendance").select("id,status,date").eq("student_id", linked.id).order("date", { ascending: false }),
      s.from("results").select("*").eq("student_id", linked.id),
      s.from("assignments").select("*").eq("class_id", linked.class_id).order("due_date"),
      s.from("timetable").select("*, teachers(full_name)").eq("class_id", linked.class_id).order("day"),
      s.from("assignment_submissions").select("*").eq("student_id", linked.id),
      s.from("fee_payments").select("*").eq("student_id", linked.id).order("paid_at", { ascending: false }),
    ]);
    att = attRes.data ?? [];
    res = resRes.data ?? [];
    asg = asgRes.data ?? [];
    tt = ttRes.data ?? [];
    submissions = subRes.error ? [] : subRes.data ?? [];
    feePayments = payRes.error ? [] : payRes.data ?? [];
  } else {
    att = sample.attendance.filter((a) => a.student_id === sampleStudent.id);
    res = sample.results.filter((r) => r.student_id === sampleStudent.id);
    asg = sample.assignments.filter((a) => a.class_id === sampleStudent.class_id);
    tt = sample.timetable.filter((t) => t.class_id === sampleStudent.class_id);
    submissions = sample.submissions.filter((sub) => sub.student_id === sampleStudent.id);
    feePayments = sample.feePayments.filter((fp) => fp.student_id === sampleStudent.id);
  }

  const annRes = await s
    .from("announcements")
    .select("id, title, body, audience, created_at")
    .order("created_at", { ascending: false })
    .limit(6);

  const rawAnnouncements = annRes.error
    ? sample.announcements
    : annRes.data?.length
      ? annRes.data
      : sample.announcements;
  const announcements = rawAnnouncements
    .filter((item) => item.audience === "all" || item.audience === (p.role === "parent" ? "parents" : "students"))
    .slice(0, 3);

  async function submitAssignment(f: FormData) {
    "use server";
    const { s, p } = await requireRole("student");
    const assignmentId = String(f.get("assignment_id") ?? "").trim();
    const submissionUrl = String(f.get("submission_url") ?? "").trim();
    const note = String(f.get("note") ?? "").trim();
    if (!assignmentId || (!submissionUrl && !note)) return;

    const { data: stu } = await s.from("students").select("id").eq("profile_id", p.id).maybeSingle();
    if (!stu) return;

    await s.from("assignment_submissions").upsert(
      {
        assignment_id: assignmentId,
        student_id: stu.id,
        submission_url: submissionUrl || null,
        note: note || null,
        grade: "Pending",
        submitted_at: new Date().toISOString(),
      },
      { onConflict: "assignment_id,student_id" }
    );
    revalidatePath("/student");
    revalidatePath("/teacher/assignments");
  }

  const pres = att.filter((a) => a.status === "present").length;
  const attPct = att.length ? Math.round((pres / att.length) * 100) : 0;

  const totalObtained = res.reduce((sum, r) => sum + Number(r.marks ?? 0), 0);
  const totalMax = res.reduce((sum, r) => sum + Number(r.total ?? 0), 0);
  const overallPct = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;
  const overallGrade = letterGrade(overallPct);
  const submissionByAsg = new Map(submissions.map((sub) => [sub.assignment_id, sub]));

  return (
    <div className="space-y-5">
      {/* Official Print Report Card Banner (shown on print) */}
      <div className="hidden border-b-2 border-navy pb-4 print:block">
        <p className="text-xs font-bold uppercase tracking-widest text-brand">EduVista™ School Management System</p>
        <h2 className="text-xl font-bold text-ink">Official Student Academic Report Card</h2>
        <p className="text-xs text-slate-600">
          Student: {me.full_name} · Class: {me.classes?.name ?? "Unassigned"} · Overall Average: {overallPct}% ({overallGrade}) · Attendance: {attPct}%
        </p>
      </div>

      <div className="rounded-3xl bg-gradient-to-r from-[#0B1F44] via-[#13326B] to-[#1D4ED8] p-6 text-white shadow-[0_20px_50px_rgba(11,31,68,0.2)] print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-indigo-200/70">
              {p.role === "parent" ? "Parent Portal" : "Student Dashboard"}
            </p>
            <h1 className="mt-1 text-2xl font-bold">
              {me.full_name} · <span className="font-serif italic text-gold">{me.classes?.name}</span>
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isSamplePreview && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-gold ring-1 ring-white/20">
                <SparklesIcon className="h-3.5 w-3.5" /> Sample Preview Data
              </span>
            )}
            <PrintButton
              label="Print Report Card"
              className="btn-lime !text-xs print:hidden"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="bento-card">
          <p className="text-xs font-medium text-slate-400">Attendance</p>
          <div className="mt-2 text-3xl font-extrabold text-ink tabular-nums">{attPct}%</div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-brand to-indigo-400" style={{ width: `${attPct}%` }} />
          </div>
        </div>

        <div className="bento-card flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">Fees (Paid / Total)</p>
            <div className="mt-2 text-3xl font-extrabold text-ink tabular-nums">
              {me.fee_paid} / {me.fee_total}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {Number(me.fee_paid) >= Number(me.fee_total) ? "Fees cleared" : "Balance pending"}
            </p>
          </div>
          <Link
            href={`/receipts/${me.id}`}
            className="mt-2 inline-flex w-fit items-center gap-1 text-xs font-semibold text-brand hover:underline print:hidden"
          >
            <PrinterIcon className="h-3.5 w-3.5" /> Print Fee Receipt
          </Link>
        </div>

        <div className="bento-card flex flex-col justify-between">
          <p className="text-xs font-medium text-slate-400">Online Class & Performance</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            {me.classes?.zoom_link ? (
              <a
                href={me.classes.zoom_link}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-lime print:hidden"
              >
                <VideoIcon className="h-4 w-4" /> Join Zoom
              </a>
            ) : (
              <p className="text-sm text-slate-400">No Zoom link set</p>
            )}
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-brand">
              GPA Grade: {res.length ? overallGrade : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="print:hidden">
        <StudentCharts
          results={res}
          attendance={att}
          feePaid={Number(me.fee_paid ?? 0)}
          feeTotal={Number(me.fee_total ?? 0)}
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <AwardIcon className="h-4 w-4 text-brand" /> Exam Results & Report Card
            </h2>
            {res.length > 0 && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                Overall {overallPct}% ({overallGrade})
              </span>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {res.map((r) => {
              const pct = Number(r.total) > 0 ? Math.round((Number(r.marks) / Number(r.total)) * 100) : 0;
              return (
                <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="font-medium text-ink">{r.subject}</span>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-brand tabular-nums">
                      {r.marks}/{r.total}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-navy">
                      {letterGrade(pct)}
                    </span>
                  </div>
                </div>
              );
            })}
            {!res.length && <p className="py-4 text-xs text-slate-400">No exam marks recorded yet.</p>}
          </div>
        </div>

        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <ClipboardListIcon className="h-4 w-4 text-brand" /> Assignments & Homework Submit
            </h2>
            <span className="text-xs text-slate-400">{asg.length} tasks</span>
          </div>
          <div className="divide-y divide-slate-100">
            {asg.map((a) => {
              const submission = submissionByAsg.get(a.id);
              const safeUrl =
                submission?.submission_url && /^https?:\/\//i.test(submission.submission_url)
                  ? submission.submission_url
                  : null;
              return (
                <div key={a.id} className="space-y-2 py-3 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-ink">{a.title}</span>
                    <div className="flex items-center gap-2">
                      {submission && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          {submission.grade || "Submitted"}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">due {a.due_date ?? "—"}</span>
                    </div>
                  </div>

                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                    >
                      <LinkIcon className="h-3 w-3" /> Submitted link
                    </a>
                  )}

                  {p.role === "student" && linked && (
                    <ActionForm
                      action={submitAssignment}
                      successTitle="Homework submitted"
                      resetOnSuccess={false}
                      className="flex flex-wrap items-center gap-1.5 print:hidden"
                    >
                      <input type="hidden" name="assignment_id" value={a.id} />
                      <input
                        name="submission_url"
                        type="url"
                        defaultValue={submission?.submission_url ?? ""}
                        placeholder="Work link (Google Doc / GitHub)"
                        className="inp !min-w-[160px] !flex-1 !py-1.5 !text-xs"
                      />
                      <input
                        name="note"
                        defaultValue={submission?.note ?? ""}
                        placeholder="Short note"
                        className="inp !w-32 !py-1.5 !text-xs"
                      />
                      <button type="submit" className="btn-secondary !px-3 !py-1.5 !text-xs">
                        <UploadIcon className="h-3 w-3" /> {submission ? "Update" : "Submit"}
                      </button>
                    </ActionForm>
                  )}
                </div>
              );
            })}
            {!asg.length && <p className="py-4 text-xs text-slate-400">No assignments posted yet.</p>}
          </div>
        </div>

        <div className="card space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
            <CalendarCheckIcon className="h-4 w-4 text-brand" /> Recent Attendance
          </h2>
          <div className="divide-y divide-slate-100">
            {att.slice(0, 6).map((a) => (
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
            {tt.map((slot) => (
              <div key={slot.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-ink">{slot.subject}</p>
                  <p className="text-xs text-slate-400">{slot.teachers?.full_name ?? "Faculty"}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-navy tabular-nums">
                  {slot.day} · {String(slot.start_time).slice(0, 5)}
                </span>
              </div>
            ))}
            {!tt.length && <p className="py-4 text-xs text-slate-400">No timetable scheduled yet.</p>}
          </div>
        </div>

        <div className="card space-y-3 print:hidden">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <WalletIcon className="h-4 w-4 text-brand" /> Fee Installment Ledger
            </h2>
            <Link href={`/receipts/${me.id}`} className="text-xs font-semibold text-brand hover:underline">
              Full Voucher
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {feePayments.map((pay) => (
              <div key={pay.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-ink">{pay.receipt_no}</p>
                  <p className="text-xs text-slate-400">{pay.note || "Fee Payment"}</p>
                </div>
                <span className="font-bold text-emerald-700 tabular-nums">Rs. {Number(pay.amount).toLocaleString()}</span>
              </div>
            ))}
            {!feePayments.length && (
              <p className="py-4 text-xs text-slate-400">
                {Number(me.fee_paid) > 0
                  ? `Rs. ${Number(me.fee_paid).toLocaleString()} total recorded on student profile.`
                  : "No fee installments recorded yet."}
              </p>
            )}
          </div>
        </div>

        <div className="card space-y-3 print:hidden">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <MegaphoneIcon className="h-4 w-4 text-amber-500" /> School Announcements
            </h2>
            <Link href="/announcements" className="text-xs font-semibold text-brand hover:underline">
              Notice Board
            </Link>
          </div>
          <div className="space-y-2.5">
            {announcements.map((item) => (
              <div key={item.id} className="rounded-2xl bg-slate-50/80 p-3">
                <p className="text-xs font-bold text-ink">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
